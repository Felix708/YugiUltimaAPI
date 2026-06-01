const express = require ('express');
const app = express();
const PORT = 3150;

const db = require('./models');
const cardRoutes = require('./routes/card.routes');
const loginRoutes = require('./routes/login.routes');
const setRoutes = require('./routes/set.routes');

db.sequelize.authenticate()
    .then(() => {console.log('DB connection successful')})
    .catch((err) => {console.error('DB connection failed:', (err.message))});

app.use(express.json());
app.use('/uploads', express.static('uploads'))
// prefix
app.use('/cards', cardRoutes)
app.use('/login', loginRoutes)
app.use('/sets', setRoutes)

app.get('/', (req, res) => {
    res.send('hello world!');
});


app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});
