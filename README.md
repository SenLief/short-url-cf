# 🔗 URL Shortener

A modern, fast, and secure URL shortener service built on Cloudflare Workers with KV storage.

## ✨ Features

- **⚡ Lightning Fast**: Powered by Cloudflare's global edge network
- **🔐 Secure**: API key authentication to prevent unauthorized access
- **⏰ Expiration Control**: Set custom expiration times for your short links
- **📅 Expiration Tracking**: Response includes exact expiration timestamp
- **🔄 Link Updates**: Update expiration time for existing links (upsert behavior)
- **🧹 Auto Cleanup**: Scheduled cron job removes expired links every 6 hours
- **🎯 Custom Slugs**: Create memorable, branded short URLs
- **🎨 Beautiful UI**: Modern glassmorphism design with Tailwind CSS
- **💾 Persistent Storage**: Uses Cloudflare KV for reliable storage
- **🌐 Global CDN**: Low latency worldwide through Cloudflare's edge network


## 🚀 Quick Start

### Prerequisites

- Node.js (v16 or higher)
- A Cloudflare account
- Wrangler CLI installed globally or as dev dependency

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd short-link
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure your KV namespace**
   
   Create a KV namespace in your Cloudflare dashboard or via CLI:
   ```bash
   wrangler kv:namespace create "URL_DB"
   ```
   
   Update `wrangler.toml` with your KV namespace ID.

4. **Set up environment variables**
   
   Create a `.dev.vars` file for local development:
   ```
   API_KEYS=your-secret-key-1,your-secret-key-2
   ```
   
   For production, set the secret via Wrangler:
   ```bash
   wrangler secret put API_KEYS
   ```

### Development

Run the development server:
```bash
npm run dev
```

The service will be available at `http://localhost:8787`

### Deployment

Deploy to Cloudflare Workers:
```bash
npm run deploy
```

## 📖 Usage

### Web Interface

1. Navigate to your worker URL (e.g., `https://short-link.your-subdomain.workers.dev`)
2. Enter your API key
3. Paste the long URL you want to shorten
4. (Optional) Add a custom slug
5. (Optional) Set expiration time in seconds
6. Click "Shorten URL" to generate your short link
7. View the expiration timestamp (or "never expires" if no expiration set)

### API Endpoints

#### Create or Update Short Link

**POST /**

Create a new short URL or update an existing one (upsert behavior).

**Headers:**
```
Content-Type: application/json
X-API-Key: your-api-key
```

**Request Body:**
```json
{
  "url": "https://example.com/very-long-url",
  "slug": "custom-slug",
  "expirationSeconds": 3600
}
```

**Response:**
```json
{
  "slug": "custom-slug",
  "shortUrl": "https://your-worker.workers.dev/custom-slug",
  "targetUrl": "https://example.com/very-long-url",
  "expiresAt": "2025-11-21T01:00:00.000Z"
}
```

**Notes:**
- If the slug already exists, the expiration time will be updated (upsert behavior)
- If no `expirationSeconds` is provided, `expiresAt` will be `null` (link never expires)
- Cloudflare KV automatically removes expired entries based on TTL

#### Redirect Short Link

**GET /:slug**

Redirects to the original URL associated with the slug.

**Example:**
```
GET https://your-worker.workers.dev/abc123
→ Redirects to the original URL
```

## 🔧 Configuration

### wrangler.toml

```toml
name = "short-link"
main = "index.js"
compatibility_date = "2023-10-30"

[[kv_namespaces]]
binding = "URL_DB"
id = "your-kv-namespace-id"
preview_id = "your-preview-kv-namespace-id"

# Scheduled cleanup (runs every 6 hours)
[triggers]
crons = ["0 */6 * * *"]
```

### Environment Variables

- **API_KEYS**: (Optional) Comma-separated list of static admin keys.
- **GITHUB_CLIENT_ID**: Client ID from your GitHub OAuth App.
- **GITHUB_CLIENT_SECRET**: Client Secret from your GitHub OAuth App.

## 🛡️ Security

- **OAuth Identity Verification**: Users must authenticate with a GitHub account > 1 year old to generate an API key.
- **API Key Authentication**: All short link creation requires a valid API key.
- **CORS Support**: Configured for cross-origin requests.
- **Secure Storage**: URLs are stored in Cloudflare KV with optional TTL.
- **Automatic Cleanup**: Scheduled task runs every 6 hours for housekeeping.

## 🎨 User Interface

The web UI features:
- Glassmorphism design with backdrop blur effects
- Gradient background (blue to purple)
- Responsive layout for all screen sizes
- Persistent API key storage in localStorage
- Copy-to-clipboard functionality
- Real-time validation and error messages
- Expiration timestamp display (human-readable format)

## 📁 Project Structure

```
short-link/
├── index.js           # Main worker code
├── package.json       # Project dependencies
├── wrangler.toml      # Cloudflare Workers configuration
├── .dev.vars          # Local environment variables (gitignored)
└── README.md          # This file
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📝 License

ISC

## 🙏 Acknowledgments

- Built with [Cloudflare Workers](https://workers.cloudflare.com/)
- Styled with [Tailwind CSS](https://tailwindcss.com/)
- Powered by [Cloudflare KV](https://developers.cloudflare.com/workers/runtime-apis/kv/)

---

Made with ❤️ using Cloudflare Workers
