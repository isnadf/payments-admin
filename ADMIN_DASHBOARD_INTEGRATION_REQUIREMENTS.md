# Admin Dashboard Integration Requirements

## Overview
This document outlines the API requirements for integrating the Palestinian Student Fund Admin Dashboard with the main Palestinian Student Fund project.

## Current Architecture
- **Admin Dashboard**: Separate Next.js application
- **Palestinian Student Fund**: Main donation website
- **Integration Method**: API calls from dashboard to main project
- **Data Flow**: Dashboard Frontend → Palestinian Fund API → Palestinian Fund Database

## Required API Endpoints

### 1. Payment Data Endpoint
**URL**: `GET /api/admin/payments`

**Query Parameters**:
- `page` (number, optional): Page number (default: 1, min: 1)
- `limit` (number, optional): Items per page (default: 20, min: 1, max: 100)
- `status` (string, optional): Filter by status (`success`, `failed`, `pending`, `cancelled`)
- `paymentMethod` (string, optional): Filter by method (`card`, `bank`)
- `startDate` (string, optional): Filter payments from this date (ISO format)
- `endDate` (string, optional): Filter payments until this date (ISO format)

**Expected Response**:
```json
{
  "success": true,
  "data": {
    "payments": [
      {
        "id": "PAY-1704067200000-A1B2C3D4",
        "orderId": "ORD-1704067200000-A1B2C3D4",
        "amount": 100.50,
        "currency": "TRY",
        "status": "success",
        "paymentMethod": "card",
        "createdAt": "2024-01-01T00:00:00.000Z",
        "updatedAt": "2024-01-01T00:00:00.000Z",
        "successAt": "2024-01-01T00:00:00.000Z",
        "failAt": null,
        "customerInfo": {
          "name": "John Doe",
          "email": "john@example.com",
          "phone": "+1234567890"
        },
        "metadata": {
          "ip": "192.168.1.1",
          "userAgent": "Mozilla/5.0...",
          "referrer": "https://example.com"
        },
        "paymentGatewayResponse": {}
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "totalPages": 8
    }
  }
}
```

### 2. Payment Statistics Endpoint
**URL**: `GET /api/admin/stats`

**Expected Response**:
```json
{
  "success": true,
  "data": {
    "totalPayments": 150,
    "totalAmount": 15750.50,
    "successfulPayments": 120,
    "failedPayments": 20,
    "pendingPayments": 8,
    "cancelledPayments": 2,
    "averageAmount": 131.25,
    "successRate": 80.0,
    "paymentsByMethod": {
      "card": 100,
      "bank": 50
    },
    "paymentsByStatus": {
      "success": 120,
      "failed": 20,
      "pending": 8,
      "cancelled": 2
    },
    "recentPayments": [
      // Last 10 payment records (same structure as above)
    ]
  }
}
```

### 3. Individual Payment Endpoint
**URL**: `GET /api/admin/payments/{orderId}`

**Path Parameters**:
- `orderId` (string, required): Order ID in format `ORD-{timestamp}-{random}`

**Expected Response**:
```json
{
  "success": true,
  "data": {
    "id": "PAY-1704067200000-A1B2C3D4",
    "orderId": "ORD-1704067200000-A1B2C3D4",
    "amount": 100.50,
    "currency": "TRY",
    "status": "success",
    "paymentMethod": "card",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z",
    "successAt": "2024-01-01T00:00:00.000Z",
    "failAt": null,
    "customerInfo": {
      "name": "John Doe",
      "email": "john@example.com",
      "phone": "+1234567890"
    },
    "metadata": {
      "ip": "192.168.1.1",
      "userAgent": "Mozilla/5.0...",
      "referrer": "https://example.com"
    },
    "paymentGatewayResponse": {}
  }
}
```

## Error Response Format
```json
{
  "success": false,
  "error": "Error message description"
}
```

**HTTP Status Codes**:
- `200`: Success
- `400`: Bad Request (invalid parameters)
- `401`: Unauthorized (authentication required)
- `404`: Not Found (payment not found)
- `500`: Internal Server Error

## Data Requirements

### Payment ID Format
- **Payment ID**: `PAY-{timestamp}-{random}` (e.g., `PAY-1704067200000-A1B2C3D4`)
- **Order ID**: `ORD-{timestamp}-{random}` (e.g., `ORD-1704067200000-A1B2C3D4`)
- **Timestamp**: 13-digit Unix timestamp in milliseconds
- **Random**: 8-character hexadecimal string (uppercase)

### Payment Status Values
- `pending`: Payment initiated but not completed
- `success`: Payment completed successfully  
- `failed`: Payment failed
- `cancelled`: Payment cancelled by user or system

### Payment Method Values
- `card`: Credit/Debit card payment
- `bank`: Bank transfer payment

### Currency
- Primary currency: `TRY` (Turkish Lira)
- Support for other currencies if applicable

### Date Formats
- All dates must be in ISO 8601 format: `2024-01-01T00:00:00.000Z`
- Query parameters `startDate` and `endDate` should accept ISO format

## Security Requirements

### Security Headers
All API responses must include these security headers:
```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: geolocation=(), microphone=(), camera=()
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

### Input Validation
- **Order ID Validation**: Must match pattern `/^ORD-\d{13}-[A-F0-9]{8}$/`
- **Payment ID Validation**: Must match pattern `/^PAY-\d{13}-[A-F0-9]{8}$/`
- **Page Parameter**: Must be >= 1
- **Limit Parameter**: Must be between 1 and 100
- **Status Parameter**: Must be one of: `success`, `failed`, `pending`, `cancelled`
- **Payment Method Parameter**: Must be one of: `card`, `bank`

### Rate Limiting
- **API Endpoints**: Max 1000 requests per 15 minutes per IP
- **Webhook Endpoints**: Max 100 requests per 15 minutes per IP

### Authentication (Optional)
If authentication is implemented:
- **Method**: Bearer token or API key
- **Header**: `Authorization: Bearer <token>` or `X-API-Key: <key>`
- **Error Response**: `401 Unauthorized` for invalid/missing credentials

## CORS Configuration
The Palestinian Student Fund project must allow CORS requests from the admin dashboard domain:
```
Access-Control-Allow-Origin: https://admin-dashboard-domain.com
Access-Control-Allow-Methods: GET, POST, PUT, DELETE
Access-Control-Allow-Headers: Content-Type, Authorization, X-API-Key
Access-Control-Allow-Credentials: true
```

## Environment Configuration
The admin dashboard expects the Palestinian Student Fund URL to be configured:
```env
NEXT_PUBLIC_PALESTINIAN_FUND_URL=https://isnadf.org
```

## Request/Response Examples

### Example 1: Get Payments with Pagination
```bash
GET /api/admin/payments?page=1&limit=10&status=success
```

### Example 2: Get Payments with Date Range
```bash
GET /api/admin/payments?startDate=2024-01-01T00:00:00.000Z&endDate=2024-01-31T23:59:59.999Z
```

### Example 3: Get Specific Payment
```bash
GET /api/admin/payments/ORD-1704067200000-A1B2C3D4
```

### Example 4: Error Response
```json
{
  "success": false,
  "error": "Page must be greater than 0"
}
```

## Implementation Checklist

### Palestinian Student Fund Project
- [ ] Implement `/api/admin/payments` endpoint with pagination and filtering
- [ ] Implement `/api/admin/stats` endpoint with comprehensive statistics
- [ ] Implement `/api/admin/payments/{orderId}` endpoint with validation
- [ ] Add input validation for all parameters
- [ ] Add security headers to all responses
- [ ] Configure CORS for admin dashboard domain
- [ ] Add rate limiting
- [ ] Add authentication (if required)
- [ ] Test all endpoints with expected data format
- [ ] Document API endpoints

### Admin Dashboard Project
- [ ] Configure Palestinian Student Fund URL in environment
- [ ] Test API connectivity
- [ ] Handle authentication tokens (if implemented)
- [ ] Implement proper error handling
- [ ] Test all dashboard features with real data
- [ ] Add retry logic for failed requests
- [ ] Add loading states for API calls

## Testing

### Production Environment
- **Palestinian Student Fund**: `https://isnadf.org`
- **Admin Dashboard**: `https://admin-dashboard-domain.com`

### API Testing Tools
- **Postman**: Import API collection for testing
- **curl**: Command-line testing
- **Browser**: Direct API calls for debugging

### Integration Testing
1. Test payment data retrieval
2. Test statistics calculation
3. Test filtering and pagination
4. Test error handling
5. Test authentication (if implemented)
6. Test CORS configuration

## Monitoring and Logging

### Security Events
Log these security events:
- `admin_api_error`: API errors
- `invalid_order_id_format`: Invalid order ID format
- `rate_limit_exceeded`: Rate limiting violations
- `unauthorized_access`: Authentication failures

### Performance Monitoring
- API response times
- Database query performance
- Error rates
- Request volume

## Support and Documentation

### API Documentation
- Endpoint specifications
- Request/response examples
- Error codes and messages
- Authentication requirements

### Troubleshooting
- Common error scenarios
- Debugging steps
- Performance optimization
- Security considerations

---

**Last Updated**: January 2024  
**Version**: 1.0  
**Contact**: Admin Dashboard Development Team
