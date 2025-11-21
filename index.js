/**
 * Cloudflare Worker URL Shortener with API Key Authentication
 */

const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>URL Shortener</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        body { font-family: 'Inter', sans-serif; }
        .glass {
            background: rgba(255, 255, 255, 0.7);
            backdrop-filter: blur(10px);
            -webkit-backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 255, 255, 0.3);
        }
    </style>
</head>
<body class="bg-gradient-to-br from-blue-100 to-purple-200 min-h-screen flex items-center justify-center p-4">
    <div class="glass rounded-2xl shadow-xl p-8 w-full max-w-md">
        <h1 class="text-3xl font-bold text-center text-gray-800 mb-6">Shorten Your Link</h1>
        
        <form id="shortenForm" class="space-y-4">
            <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">API Key</label>
                <div class="flex gap-2">
                    <input type="password" id="apiKey" required placeholder="Enter your API key" 
                        class="flex-1 px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition">
                    <a href="/auth/github" target="_blank" class="bg-gray-800 hover:bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-medium transition flex items-center whitespace-nowrap">
                        <svg class="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
                        Get Key
                    </a>
                </div>
                <p class="text-xs text-gray-500 mt-1">GitHub account > 1 year old required</p>
            </div>

            <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Long URL</label>
                <input type="url" id="url" required placeholder="https://example.com" 
                    class="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition">
            </div>

            <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Custom Slug (Optional)</label>
                <input type="text" id="slug" placeholder="my-link" 
                    class="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition">
            </div>

            <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Expiration (Hours)</label>
                <input type="number" id="expiration" placeholder="168" value="168"
                    class="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition">
                <p class="text-xs text-gray-500 mt-1">Default: 7 days. Clear for never.</p>
            </div>

            <button type="submit" 
                class="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition duration-200 transform hover:scale-[1.02]">
                Shorten URL
            </button>
        </form>

        <div id="result" class="hidden mt-6 p-4 bg-green-50 rounded-lg border border-green-200">
            <p class="text-sm text-green-800 font-medium mb-2">Success! Here's your short link:</p>
            <div class="flex items-center gap-2">
                <input type="text" id="shortUrl" readonly 
                    class="w-full px-3 py-1.5 bg-white border border-green-300 rounded text-sm text-gray-600 outline-none">
                <button onclick="copyToClipboard()" class="text-green-600 hover:text-green-800 font-medium text-sm">
                    Copy
                </button>
            </div>
            <p id="expirationInfo" class="text-xs text-green-700 mt-2"></p>
        </div>

        <div id="error" class="hidden mt-6 p-4 bg-red-50 rounded-lg border border-red-200 text-red-700 text-sm text-center"></div>
    </div>

    <script>
        // Load saved API key from localStorage
        const savedKey = localStorage.getItem('apiKey');
        if (savedKey) {
            document.getElementById('apiKey').value = savedKey;
        }

        document.getElementById('shortenForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = e.target.querySelector('button');
            const originalText = btn.innerText;
            btn.innerText = 'Shortening...';
            btn.disabled = true;

            const apiKey = document.getElementById('apiKey').value;
            const url = document.getElementById('url').value;
            const slug = document.getElementById('slug').value;
            const expirationHours = document.getElementById('expiration').value;

            // Save API key to localStorage
            localStorage.setItem('apiKey', apiKey);

            const resultDiv = document.getElementById('result');
            const errorDiv = document.getElementById('error');
            resultDiv.classList.add('hidden');
            errorDiv.classList.add('hidden');

            try {
                const res = await fetch('/', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-API-Key': apiKey
                    },
                    body: JSON.stringify({
                        url,
                        slug: slug || undefined,
                        expirationSeconds: expirationHours ? parseInt(expirationHours) * 3600 : undefined
                    })
                });

                if (res.ok) {
                    const data = await res.json();
                    document.getElementById('shortUrl').value = data.shortUrl;
                    
                    // Display expiration info
                    const expirationInfo = document.getElementById('expirationInfo');
                    if (data.expiresAt) {
                        const expirationDate = new Date(data.expiresAt);
                        expirationInfo.innerText = 'Expires at: ' + expirationDate.toLocaleString();
                    } else {
                        expirationInfo.innerText = 'This link never expires';
                    }
                    
                    resultDiv.classList.remove('hidden');
                } else {
                    const text = await res.text();
                    errorDiv.innerText = 'Error: ' + text;
                    errorDiv.classList.remove('hidden');
                }
            } catch (err) {
                errorDiv.innerText = 'Network Error';
                errorDiv.classList.remove('hidden');
            } finally {
                btn.innerText = originalText;
                btn.disabled = false;
            }
        });

        function copyToClipboard() {
            const copyText = document.getElementById("shortUrl");
            copyText.select();
            copyText.setSelectionRange(0, 99999); 
            navigator.clipboard.writeText(copyText.value);
            alert("Copied to clipboard!");
        }
    </script>
</body>
</html>
`;

async function validateApiKey(apiKey, env) {
    if (!apiKey) return false;

    // 1. Check static keys (legacy/admin)
    if (env.API_KEYS) {
        const keyList = env.API_KEYS.split(',').map(k => k.trim());
        if (keyList.includes(apiKey)) return true;
    }

    // 2. Check KV for generated keys
    const keyData = await env.URL_DB.get(`KEY_${apiKey}`);
    return !!keyData;
}

async function handleRequest(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;

    // Robust CORS handling
    const origin = request.headers.get("Origin") || "*";
    const corsHeaders = {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, X-API-Key",
        "Access-Control-Max-Age": "86400", // Cache preflight for 24 hours
    };

    // Handle CORS preflight requests
    if (request.method === "OPTIONS") {
        return new Response(null, {
            status: 204, // No Content is standard for OPTIONS
            headers: corsHeaders,
        });
    }

    // GET / - Serve Web UI
    if (request.method === "GET" && pathname === "/") {
        return new Response(html, {
            headers: {
                "Content-Type": "text/html",
                ...corsHeaders
            },
        });
    }

    // GET /auth/github - Redirect to GitHub OAuth
    if (request.method === "GET" && pathname === "/auth/github") {
        const clientId = env.GITHUB_CLIENT_ID;
        if (!clientId) return new Response("GitHub Client ID not configured", { status: 500 });

        const redirectUri = `${url.origin}/auth/github/callback`;
        const githubAuthUrl = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&scope=read:user`;

        return Response.redirect(githubAuthUrl, 302);
    }

    // GET /auth/github/callback - Handle OAuth callback
    if (request.method === "GET" && pathname === "/auth/github/callback") {
        const code = url.searchParams.get("code");
        if (!code) return new Response("Missing code", { status: 400 });

        try {
            // 1. Exchange code for access token
            const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                    "User-Agent": "Cloudflare-Workers-Short-Link"
                },
                body: JSON.stringify({
                    client_id: env.GITHUB_CLIENT_ID,
                    client_secret: env.GITHUB_CLIENT_SECRET,
                    code,
                })
            });

            const tokenData = await tokenResponse.json();
            if (tokenData.error) throw new Error(tokenData.error_description);

            const accessToken = tokenData.access_token;

            // 2. Get User Info
            const userResponse = await fetch("https://api.github.com/user", {
                headers: {
                    "Authorization": `Bearer ${accessToken}`,
                    "User-Agent": "Cloudflare-Workers-Short-Link"
                }
            });

            const userData = await userResponse.json();

            // 3. Check Account Age (> 1 year)
            const createdAt = new Date(userData.created_at);
            const oneYearAgo = new Date();
            oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

            if (createdAt > oneYearAgo) {
                return new Response(`
                    <html>
                        <body style="font-family: sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; background: #f3f4f6;">
                            <div style="background: white; padding: 2rem; border-radius: 1rem; box-shadow: 0 4px 6px rgba(0,0,0,0.1); max-width: 400px; text-align: center;">
                                <h1 style="color: #dc2626; margin-bottom: 1rem;">Access Denied</h1>
                                <p style="color: #4b5563; margin-bottom: 1.5rem;">Sorry, your GitHub account must be at least 1 year old to generate an API key.</p>
                                <p style="color: #6b7280; font-size: 0.875rem;">Account created: ${createdAt.toLocaleDateString()}</p>
                            </div>
                        </body>
                    </html>
                `, { headers: { "Content-Type": "text/html" } });
            }

            // 4. Generate and Store API Key
            const newApiKey = crypto.randomUUID();
            await env.URL_DB.put(`KEY_${newApiKey}`, JSON.stringify({
                githubUser: userData.login,
                githubId: userData.id,
                createdAt: new Date().toISOString()
            }));

            // 5. Return Key to User
            return new Response(`
                <html>
                    <body style="font-family: sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; background: #f0f9ff;">
                        <div style="background: white; padding: 2rem; border-radius: 1rem; box-shadow: 0 4px 6px rgba(0,0,0,0.1); max-width: 500px; text-align: center;">
                            <h1 style="color: #059669; margin-bottom: 1rem;">Success!</h1>
                            <p style="color: #4b5563; margin-bottom: 1rem;">Here is your API Key. Please copy it immediately, it will not be shown again.</p>
                            <div style="background: #f3f4f6; padding: 1rem; border-radius: 0.5rem; font-family: monospace; font-size: 1.25rem; margin-bottom: 1.5rem; word-break: break-all; border: 1px solid #d1d5db;">
                                ${newApiKey}
                            </div>
                            <a href="/" style="background: #2563eb; color: white; text-decoration: none; padding: 0.75rem 1.5rem; border-radius: 0.5rem; font-weight: bold;">Go to App</a>
                        </div>
                    </body>
                </html>
            `, { headers: { "Content-Type": "text/html" } });

        } catch (e) {
            return new Response("Auth Error: " + e.message, { status: 500 });
        }
    }

    // GET /:slug - Redirect to original URL
    if (request.method === "GET" && pathname !== "/") {
        const slug = pathname.slice(1);
        const storedData = await env.URL_DB.get(slug);

        if (storedData) {
            // Try to parse as JSON (new format), fallback to plain string (legacy)
            let targetUrl;
            try {
                const data = JSON.parse(storedData);
                targetUrl = data.url;
            } catch (e) {
                // Legacy format: plain URL string
                targetUrl = storedData;
            }

            return Response.redirect(targetUrl, 302);
        } else {
            return new Response("URL not found", {
                status: 404,
                headers: corsHeaders
            });
        }
    }

    // POST / - Create or update short link (upsert)
    if (request.method === "POST" && pathname === "/") {
        // 1. Authentication (API Key check)
        const apiKey = request.headers.get("X-API-Key");

        const isValid = await validateApiKey(apiKey, env);
        if (!isValid) {
            return new Response("Unauthorized: Invalid API Key", {
                status: 401,
                headers: corsHeaders
            });
        }

        // 2. Parse Body
        let body;
        try {
            body = await request.json();
        } catch (e) {
            return new Response("Invalid JSON", {
                status: 400,
                headers: corsHeaders
            });
        }

        const { url: targetUrl, slug: customSlug, expirationSeconds } = body;

        if (!targetUrl) {
            return new Response("Missing 'url' in body", {
                status: 400,
                headers: corsHeaders
            });
        }

        // 3. Generate or use custom slug
        const slug = customSlug || Math.random().toString(36).substring(2, 8);

        // 4. Calculate expiration timestamp
        let expiresAt = null;
        const options = {};
        if (expirationSeconds) {
            expiresAt = new Date(Date.now() + expirationSeconds * 1000).toISOString();
            options.expirationTtl = expirationSeconds;
        }

        // 5. Store in KV with metadata (upsert behavior)
        const metadata = {
            url: targetUrl,
            expiresAt: expiresAt,
            createdAt: new Date().toISOString()
        };

        await env.URL_DB.put(slug, JSON.stringify(metadata), options);

        // 6. Return result
        const shortUrl = `${url.origin}/${slug}`;
        return new Response(JSON.stringify({
            slug,
            shortUrl,
            targetUrl,
            expiresAt
        }), {
            headers: {
                "Content-Type": "application/json",
                ...corsHeaders
            },
        });
    }

    return new Response("Not Found", {
        status: 404,
        headers: corsHeaders
    });
}

export default {
    async fetch(request, env, ctx) {
        try {
            return await handleRequest(request, env, ctx);
        } catch (e) {
            console.error("Worker Error:", e);
            return new Response("Internal Server Error: " + e.message, {
                status: 500,
                headers: {
                    "Access-Control-Allow-Origin": "*", // Fallback CORS
                    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
                }
            });
        }
    },

    // Scheduled event for cleanup of expired links
    async scheduled(event, env, ctx) {
        // Note: KV already handles TTL expiration automatically
        // This is mainly for logging and potential custom cleanup logic
        console.log('Scheduled cleanup task running at:', new Date().toISOString());

        // In the future, you could implement custom cleanup logic here
        // For example, maintaining a separate index of all links for analytics
    },
};
