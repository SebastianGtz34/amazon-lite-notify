const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, PutCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const { v4: uuidv4 } = require('uuid');

const client = new DynamoDBClient({});
const db = DynamoDBDocumentClient.from(client);
const TABLE = process.env.NOTIFICATIONS_TABLE;

const response = (statusCode, body) => ({
  statusCode,
  headers: {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Credentials': true,
  },
  body: JSON.stringify(body),
});

// Notifica a un usuario sobre su compra
module.exports.notifyPurchase = async (event) => {
  const { userId, orderId, total } = JSON.parse(event.body);

  const notification = {
    id: uuidv4(),
    type: 'PURCHASE',
    userId,
    orderId,
    message: `Tu compra por $${total} fue recibida exitosamente. Orden: ${orderId}`,
    sentAt: new Date().toISOString(),
    status: 'sent',
  };

  await db.send(new PutCommand({ TableName: TABLE, Item: notification }));
  return response(201, { message: 'Notificación de compra enviada', notification });
};

// Envía una promoción a usuarios
module.exports.sendPromotion = async (event) => {
  const { title, discount, targetUsers } = JSON.parse(event.body);

  const notifications = await Promise.all(
    targetUsers.map((userId) => {
      const notification = {
        id: uuidv4(),
        type: 'PROMOTION',
        userId,
        message: `¡Promoción especial! ${title} — ${discount}% de descuento`,
        sentAt: new Date().toISOString(),
        status: 'sent',
      };
      return db.send(new PutCommand({ TableName: TABLE, Item: notification }))
        .then(() => notification);
    })
  );

  return response(201, {
    message: `Promoción enviada a ${notifications.length} usuarios`,
    notifications,
  });
};

// Alerta que un producto se agotó
module.exports.stockAlert = async (event) => {
  const { productId, productName } = JSON.parse(event.body);

  const notification = {
    id: uuidv4(),
    type: 'STOCK_ALERT',
    productId,
    message: `El producto "${productName}" se ha agotado. ID: ${productId}`,
    sentAt: new Date().toISOString(),
    status: 'sent',
  };

  await db.send(new PutCommand({ TableName: TABLE, Item: notification }));
  return response(201, { message: 'Alerta de stock enviada', notification });
};
