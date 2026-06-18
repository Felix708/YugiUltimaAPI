const express = require('express');
const app = express();
const PORT = 3150;

const db = require('./models');
const cardRoutes = require('./routes/card.routes');
const loginRoutes = require('./routes/login.routes');
const setRoutes = require('./routes/set.routes');
const cardPrintRoutes = require('./routes/card_prints.routes');
const userRoutes = require('./routes/user.routes');
const inventoryRoutes = require('./routes/inventory.routes');
const orderRoutes = require('./routes/order.routes');

const { verifyToken } = require('./middleware/auth');

db.sequelize.authenticate()
    .then(() => { console.log('DB connection successful') })
    .catch((err) => { console.error('DB connection failed:', (err.message)) });

// CORS Middleware
app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

app.use(express.json());
app.use('/uploads', express.static('uploads'))
// prefix
app.use('/cards', cardRoutes)
app.use('/sets', setRoutes)
app.use('/card-prints', cardPrintRoutes)
app.use('/inventory', inventoryRoutes)
app.use('/users', userRoutes)
app.use('/login', loginRoutes)
app.use('/order', orderRoutes)

app.get('/', (req, res) => {
    res.send('hello world!');
});


app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});
