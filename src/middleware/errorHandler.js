import config from '../config/index.js';
import { HTTP_STATUS } from '../config/constants.js';

const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
    let message = err.message || 'Internal Server Error';

    if (err.name === 'ValidationError') {
        statusCode = HTTP_STATUS.BAD_REQUEST;
        message = Object.values(err.errors).map(e => e.message).join(', ');
    }

    if (err.code === 11000) {
        statusCode = HTTP_STATUS.BAD_REQUEST;
        message = 'Duplicate field value entered';
    }

    const response = {
        success: false,
        message,
        ...(config.nodeEnv === 'development' && {
            stack: err.stack,
            error: err
        })
    };

    res.status(statusCode).json(response);
};

export default errorHandler;
