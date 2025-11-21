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
                <input type="password" id="apiKey" required placeholder="Enter your API key" 
                    class="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition">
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
                <label class="block text-sm font-medium text-gray-700 mb-1">Expiration (Seconds, Optional)</label>
                <input type="number" id="expiration" placeholder="3600" 
                    class="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition">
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
            const expiration = document.getElementById('expiration').value;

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
                        expirationSeconds: expiration ? parseInt(expiration) : undefined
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

function validateApiKey(apiKey, validKeys) {
    if (!apiKey || !validKeys) return false;
    const keyList = validKeys.split(',').map(k => k.trim());
    return keyList.includes(apiKey);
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

        if (!validateApiKey(apiKey, env.API_KEYS)) {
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
