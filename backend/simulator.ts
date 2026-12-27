import { EventEmitter } from 'node:events';
import { getDb } from '../database/db.ts';
import { logInfo } from './logger.ts';

export const ORDER_LIFECYCLE = ['PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'] as const;

const STATUS_NOTES: Record<string, string> = {
  ACCEPTED: 'Kitchen confirmed your order and reserved ingredients (simulated).',
  PREPARING: 'Chef is freshly preparing your dishes (simulated).',
  OUT_FOR_DELIVERY: 'Order picked up by simulated delivery partner and en route.',
  DELIVERED: 'Order delivered. Enjoy your meal! (simulated lifecycle complete).',
};

export const orderEvents = new EventEmitter();
orderEvents.setMaxListeners(100);

export function emitOrderUpdate(orderId: string, userId: string, payload: unknown): void {
  orderEvents.emit(`order:${orderId}`, payload);
  orderEvents.emit(`user:${userId}`, payload);
}

let simulatorTimer: NodeJS.Timeout | null = null;

export function advanceEligibleOrdersOnce(): number {
  const db = getDb();
  const intervalSec = Math.max(5, Math.round(Number(process.env.ORDER_SIMULATOR_INTERVAL_MS || 12000) / 1000));

  const active = db
    .prepare(`
      SELECT id, user_id, status, updated_at
      FROM orders
      WHERE status IN ('PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY')
    `)
    .all() as Array<{ id: string; user_id: string; status: string; updated_at: string }>;

  let progressed = 0;

  for (const ord of active) {
    const updatedMs = new Date(`${ord.updated_at.replace(' ', 'T')}Z`).getTime();
    if (Number.isNaN(updatedMs)) continue;
    const elapsedSec = (Date.now() - updatedMs) / 1000;
    if (elapsedSec < intervalSec) continue;

    const idx = ORDER_LIFECYCLE.indexOf(ord.status as (typeof ORDER_LIFECYCLE)[number]);
    if (idx === -1 || idx >= ORDER_LIFECYCLE.length - 1) continue;

    const nextStatus = ORDER_LIFECYCLE[idx + 1];
    const note = STATUS_NOTES[nextStatus] ?? `Status transitioned to ${nextStatus} (simulated).`;

    const tx = db.transaction(() => {
      db.prepare(`
        UPDATE orders
        SET status = ?, updated_at = datetime('now')
        WHERE id = ? AND status = ?
      `).run(nextStatus, ord.id, ord.status);

      db.prepare(`
        INSERT INTO order_status_history (order_id, status, note)
        VALUES (?, ?, ?)
      `).run(ord.id, nextStatus, note);
    });
    tx();
    progressed++;

    const updatedOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(ord.id) as {
      id: string;
      restaurant_id: string;
      restaurant_name: string;
      confirmation_id: string;
      status: string;
      delivery_address: string;
      city: string;
      subtotal: number;
      delivery_fee: number;
      taxes: number;
      total: number;
      eta_min: number;
      prep_time_min: number;
      travel_time_min: number;
      cancel_reason: string | null;
      created_at: string;
      updated_at: string;
    };
    const items = db
      .prepare('SELECT dish_id, dish_name, diet, is_jain, quantity, unit_price, line_total FROM order_items WHERE order_id = ?')
      .all(ord.id) as Array<{
      dish_id: string;
      dish_name: string;
      diet: string;
      is_jain: number;
      quantity: number;
      unit_price: number;
      line_total: number;
    }>;
    const history = db
      .prepare('SELECT status, note, created_at FROM order_status_history WHERE order_id = ? ORDER BY id ASC')
      .all(ord.id) as Array<{ status: string; note: string; created_at: string }>;

    emitOrderUpdate(ord.id, ord.user_id, {
      id: updatedOrder.id,
      restaurantId: updatedOrder.restaurant_id,
      restaurantName: updatedOrder.restaurant_name,
      confirmationId: updatedOrder.confirmation_id,
      status: updatedOrder.status,
      canCancel: updatedOrder.status === 'PLACED' || updatedOrder.status === 'ACCEPTED',
      deliveryAddress: updatedOrder.delivery_address,
      city: updatedOrder.city,
      subtotal: updatedOrder.subtotal,
      deliveryFee: updatedOrder.delivery_fee,
      taxes: updatedOrder.taxes,
      total: updatedOrder.total,
      etaMin: updatedOrder.eta_min,
      prepTimeMin: updatedOrder.prep_time_min,
      travelTimeMin: updatedOrder.travel_time_min,
      simulatedTracking: true,
      trackingDisclaimer: 'Delivery progress and travel time are simulated estimates, not live GPS telemetry.',
      cancelReason: updatedOrder.cancel_reason,
      createdAt: updatedOrder.created_at,
      updatedAt: updatedOrder.updated_at,
      items: items.map((i) => ({
        dishId: i.dish_id,
        dishName: i.dish_name,
        diet: i.diet,
        isJain: Boolean(i.is_jain),
        quantity: i.quantity,
        unitPrice: i.unit_price,
        lineTotal: i.line_total,
      })),
      statusHistory: history.map((h) => ({
        status: h.status,
        note: h.note,
        timestamp: h.created_at,
      })),
    });
  }

  return progressed;
}

export function startOrderSimulator(): void {
  if (simulatorTimer) return;
  if (process.env.ORDER_SIMULATOR_ENABLED === 'false') {
    logInfo('simulator', 'Order simulator disabled via ORDER_SIMULATOR_ENABLED=false');
    return;
  }

  const checkMs = 3000;
  simulatorTimer = setInterval(() => {
    try {
      const progressed = advanceEligibleOrdersOnce();
      if (progressed > 0) {
        logInfo('simulator', `Advanced ${progressed} simulated order(s)`);
      }
    } catch {
      // ignore transient errors during shutdown
    }
  }, checkMs);
  simulatorTimer.unref?.();
  logInfo('simulator', `Order simulator running (interval ${process.env.ORDER_SIMULATOR_INTERVAL_MS || 12000}ms)`);
}

export function stopOrderSimulator(): void {
  if (simulatorTimer) {
    clearInterval(simulatorTimer);
    simulatorTimer = null;
  }
}
