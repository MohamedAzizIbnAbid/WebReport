const sql = require('mssql');

const config = {
  user: 'tks',
  password: '1925',
  server: 'LAPTOP-PC7O5483',
  database: 'LEPS_REPLICATION',
  options: {
    trustServerCertificate: true,
    trustedConnection: true,
    enableArithAbort: true,
  },
  port: 1433,
};

const poolPromise = new sql.ConnectionPool(config)
  .connect()
  .then(pool => {
    console.log('Connected to SQL Server');
    return pool;
  })
  .catch(err => {
    console.log('Database connection failed: ', err.message);
    throw err;
  });

module.exports = {
  sql,
  poolPromise,
};