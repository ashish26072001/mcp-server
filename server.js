import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "Currency Converter MCP Server",
  version: "1.0.0",
});

server.tool(
  "convertCurrency",
  "Convert amount from one currency to another (no API key required)",
  {
    amount: z.number().positive().describe("Amount to convert, e.g., 100"),
    from: z
      .string()
      .trim()
      .regex(/^[A-Za-z]{3}$/, "Currency code must contain exactly 3 letters")
      .describe("Base currency code, e.g., USD"),
    to: z
      .string()
      .trim()
      .regex(/^[A-Za-z]{3}$/, "Currency code must contain exactly 3 letters")
      .describe("Target currency code, e.g., INR"),
  },
  async ({ amount, from, to }) => {
    const baseCurrency = from.toUpperCase();
    const targetCurrency = to.toUpperCase();

    try {
      const res = await fetch(
        `https://open.er-api.com/v6/latest/${encodeURIComponent(baseCurrency)}`
      );
      if (!res.ok) {
        throw new Error(`Exchange-rate service returned HTTP ${res.status}`);
      }

      const data = await res.json();
      const rate = data.rates?.[targetCurrency];

      if (data.result !== "success" || typeof rate !== "number") {
        return {
          content: [
            {
              type: "text",
              text: `Conversion failed or unsupported currency: ${targetCurrency}`,
            },
          ],
        };
      }

      const converted = (amount * rate).toFixed(2);
      return {
        content: [
          {
            type: "text",
            text: `${amount} ${baseCurrency} ≈ ${converted} ${targetCurrency}`,
          },
        ],
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        content: [{ type: "text", text: `Error: ${message}` }],
      };
    }
  }
);

async function startServer() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("MCP Currency Converter Server started and ready to receive requests");
}

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
