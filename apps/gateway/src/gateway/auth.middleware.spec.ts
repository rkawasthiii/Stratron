import { createAuthMiddleware } from './auth.middleware';

describe('createAuthMiddleware', () => {
  const createResponse = () => ({
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  });

  it('skips auth for public paths', async () => {
    const jwtService = { verifyAsync: jest.fn() };
    const middleware = createAuthMiddleware(jwtService as never);
    const next = jest.fn();

    await middleware(
      { path: '/auth/login', method: 'POST', headers: {} } as never,
      createResponse() as never,
      next,
    );

    expect(next).toHaveBeenCalled();
    expect(jwtService.verifyAsync).not.toHaveBeenCalled();
  });

  it('rejects requests without a bearer token', async () => {
    const jwtService = { verifyAsync: jest.fn() };
    const middleware = createAuthMiddleware(jwtService as never);
    const response = createResponse();

    await middleware(
      {
        path: '/users',
        method: 'GET',
        headers: {},
        requestId: 'req-1',
      } as never,
      response as never,
      jest.fn(),
    );

    expect(response.status).toHaveBeenCalledWith(401);
    expect(response.json).toHaveBeenCalledWith({
      message: 'Missing Bearer token',
      requestId: 'req-1',
    });
  });

  it('rejects requests when token tenant does not match request tenant', async () => {
    const jwtService = {
      verifyAsync: jest.fn().mockResolvedValue({
        sub: 'user-1',
        tenantId: 'tenant-a',
      }),
    };
    const middleware = createAuthMiddleware(jwtService as never);
    const response = createResponse();

    await middleware(
      {
        path: '/users',
        method: 'GET',
        headers: { authorization: 'Bearer token' },
        tenant: { id: 'tenant-b' },
        requestId: 'req-2',
      } as never,
      response as never,
      jest.fn(),
    );

    expect(response.status).toHaveBeenCalledWith(401);
    expect(response.json).toHaveBeenCalledWith({
      message: 'Token tenant does not match the request tenant',
      requestId: 'req-2',
    });
  });

  it('attaches user headers for valid requests', async () => {
    const jwtService = {
      verifyAsync: jest.fn().mockResolvedValue({
        sub: 'user-1',
        email: 'owner@acme.com',
        role: 'owner',
        tenantId: 'tenant-a',
      }),
    };
    const middleware = createAuthMiddleware(jwtService as never);
    const next = jest.fn();
    const request = {
      path: '/users',
      method: 'GET',
      headers: { authorization: 'Bearer token' },
      tenant: { id: 'tenant-a' },
    } as never;

    await middleware(request, createResponse() as never, next);

    expect(request.user).toEqual({
      sub: 'user-1',
      email: 'owner@acme.com',
      role: 'owner',
      tenantId: 'tenant-a',
    });
    expect(request.headers['x-user-id']).toBe('user-1');
    expect(request.headers['x-user-role']).toBe('owner');
    expect(request.headers['x-user-email']).toBe('owner@acme.com');
    expect(next).toHaveBeenCalled();
  });
});
