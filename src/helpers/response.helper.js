import { HTTP_STATUS } from '../config/constants.js';

class ResponseHelper {
    static success(res, data, message = 'Success', statusCode = HTTP_STATUS.OK) {
        return res.status(statusCode).json({
            success: true,
            message,
            data
        });
    }

    static created(res, data, message = 'Created successfully') {
        return this.success(res, data, message, HTTP_STATUS.CREATED);
    }

    static error(res, message, statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR, errors = null) {
        const response = {
            success: false,
            message
        };

        if (errors) {
            response.errors = errors;
        }

        return res.status(statusCode).json(response);
    }

    static notFound(res, message = 'Resource not found') {
        return this.error(res, message, HTTP_STATUS.NOT_FOUND);
    }

    static badRequest(res, message = 'Bad request', errors = null) {
        return this.error(res, message, HTTP_STATUS.BAD_REQUEST, errors);
    }

    static unauthorized(res, message = 'Unauthorized') {
        return this.error(res, message, HTTP_STATUS.UNAUTHORIZED);
    }

    static paginated(res, data, page, limit, total) {
        return res.status(HTTP_STATUS.OK).json({
            success: true,
            data,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        });
    }
}

export default ResponseHelper;
