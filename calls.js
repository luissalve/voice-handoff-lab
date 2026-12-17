'use strict';

const CALLS = [
  {
    id: 'en',
    title: 'Delivery reschedule',
    annotations: [
      { label: 'Order ID', value: '42', turn: 3 },
      { label: 'Delivery', value: 'Thursday morning', turn: 1 },
      { label: 'Delivery', value: 'Friday morning', turn: 3 },
      { label: 'Follow-up', value: 'Confirm by email', turn: 5 },
      { label: 'Route to', value: 'Dispatch', turn: 6 },
    ],
    resolution: 'Use Friday morning',
    note: 'Check availability before confirming the new delivery time by email.',
    turns: [
      { speaker: 'Caller', text: 'Please move our delivery to Thursday morning.' },
      { speaker: 'Agent', text: 'Which order should I look up?' },
      { speaker: 'Caller', text: 'Order forty two. Sorry, make that Friday morning.' },
      { speaker: 'Agent', text: 'Friday morning for order forty two. Is that right?' },
      { speaker: 'Caller', text: 'Yes. Can someone confirm the new time by email?' },
      { speaker: 'Agent', text: 'I’ll pass that request to dispatch.' },
    ],
  },
  {
    id: 'es',
    title: 'Replacement request',
    annotations: [
      { label: 'Request', value: 'Replace damaged box', turn: 1 },
      { label: 'Order ID', value: null, turn: 3 },
      { label: 'Follow-up', value: 'Call tomorrow', turn: 3 },
      { label: 'Call window', value: 'Afternoon', turn: 5 },
      { label: 'Route to', value: 'Support', turn: 6 },
    ],
    resolution: 'Route for order lookup',
    note: 'Ask for the order number on the callback before arranging a replacement.',
    turns: [
      { speaker: 'Caller', text: 'Recibí una caja dañada. Necesito un reemplazo.' },
      { speaker: 'Agent', text: '¿Tiene el número del pedido?' },
      { speaker: 'Caller', text: 'Ahora no lo tengo. ¿Me pueden llamar mañana?' },
      { speaker: 'Agent', text: 'Claro, ¿por la mañana o por la tarde?' },
      { speaker: 'Caller', text: 'Por la tarde, por favor.' },
      { speaker: 'Agent', text: 'Le pasaré su solicitud al equipo de soporte.' },
    ],
  },
];

if (typeof module !== 'undefined') module.exports = CALLS;
