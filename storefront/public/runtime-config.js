window.__STOREFRONT_RUNTIME_CONFIG__ = {
  apiBaseUrl: '/api/v1',
  // Configura un OAuth Client ID de Google valido para tu entorno local.
  // Debe ser el mismo valor que uses en backend/.env -> STOREFRONT_GOOGLE_CLIENT_ID.
  googleClientId: '98147384256-po8ctu3cllr6asc52e8i95s5fgb4fvd6.apps.googleusercontent.com',
  // Estos son los origenes locales esperados por el storefront. Ademas de declararlos aqui,
  // debes registrarlos como Authorized JavaScript origins en Google Cloud Console.
  googleAllowedOrigins: ['http://localhost:4200', 'http://127.0.0.1:4200']
};
