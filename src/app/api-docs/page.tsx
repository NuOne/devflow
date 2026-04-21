import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "DevFlow API · Swagger UI",
  description: "Interactive API documentation for the DevFlow backend.",
};

// Swagger UI is loaded from a CDN so we don't have to add it as an npm
// dependency. The spec itself lives at /public/openapi.json and is served
// statically by Next.
const SWAGGER_VERSION = "5.17.14";
const CSS_HREF = `https://unpkg.com/swagger-ui-dist@${SWAGGER_VERSION}/swagger-ui.css`;
const JS_BUNDLE = `https://unpkg.com/swagger-ui-dist@${SWAGGER_VERSION}/swagger-ui-bundle.js`;
const JS_PRESET = `https://unpkg.com/swagger-ui-dist@${SWAGGER_VERSION}/swagger-ui-standalone-preset.js`;

export default function ApiDocsPage() {
  // Tiny init script — just hands the spec URL to Swagger UI once both JS
  // bundles have loaded. `withCredentials: true` makes the "Try it out"
  // requests send the next-auth session cookie so authenticated endpoints
  // actually work from this page.
  const initScript = `
    window.addEventListener('load', function () {
      window.ui = SwaggerUIBundle({
        url: '/openapi.json',
        dom_id: '#swagger-ui',
        deepLinking: true,
        docExpansion: 'list',
        defaultModelsExpandDepth: 1,
        tryItOutEnabled: true,
        requestInterceptor: function (req) {
          req.credentials = 'include';
          return req;
        },
        presets: [
          SwaggerUIBundle.presets.apis,
          SwaggerUIStandalonePreset.slice(1) // drop the top bar
        ],
        layout: 'BaseLayout',
      });
    });
  `;

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-css-tags */}
      <link rel="stylesheet" href={CSS_HREF} />
      <div className="min-h-screen bg-white">
        <div id="swagger-ui" />
      </div>
      <script src={JS_BUNDLE} async />
      <script src={JS_PRESET} async />
      <script
        // Inline init — runs after the two bundles fire their `load`
        // events. Safe because the markup is constant.
        dangerouslySetInnerHTML={{ __html: initScript }}
      />
    </>
  );
}
