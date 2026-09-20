import { NextResponse } from "next/server";

export async function GET() {
  const openApiSpec = {
    openapi: "3.0.3",
    info: {
      title: "TNT Construction & Trading ERP Enterprise REST API",
      version: "1.0.0",
      description:
        "High-performance REST API and Webhook infrastructure for TNT Construction & Trading. Provides secure, authenticated access to HR workforce directories, civil engineering projects, ESA-standard material inventories, and heavy equipment telemetry under FDRE Electronic Signature Proclamation No. 1072/2018.",
      contact: {
        name: "TNT Construction & Trading IT & Systems Directorate",
        email: "systems@tntconstruction.et",
        url: "https://tntconstruction.et",
      },
      license: {
        name: "Proprietary & Confidential - TNT Construction & Trading",
      },
    },
    servers: [
      {
        url: "/api/v1",
        description: "Primary TNT ERP Gateway",
      },
    ],
    security: [
      {
        BearerAuth: [],
      },
    ],
    paths: {
      "/hr/employees": {
        get: {
          tags: ["Human Resources"],
          summary: "List Active Workforce",
          description:
            "Returns active personnel across all regional project sites and headquarters, supporting biometric time-tracking integrations and payroll synching.",
          responses: {
            "200": {
              description: "List of active employees retrieved successfully.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      count: { type: "integer", example: 42 },
                      data: {
                        type: "array",
                        items: {
                          type: "object",
                          properties: {
                            id: { type: "string" },
                            employeeCode: { type: "string", example: "EMP-001" },
                            firstName: { type: "string", example: "Abebe" },
                            lastName: { type: "string", example: "Kebede" },
                            department: { type: "string", example: "ENGINEERING" },
                            position: { type: "string", example: "Senior Resident Engineer" },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            "401": { $ref: "#/components/responses/UnauthorizedError" },
          },
        },
      },
      "/projects": {
        get: {
          tags: ["Projects & CPM"],
          summary: "List Active Civil Works Projects",
          description:
            "Fetches all ongoing civil engineering contracts, site locations, execution timelines, and latest progress milestones.",
          responses: {
            "200": {
              description: "Active project directory with progress data.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      count: { type: "integer", example: 8 },
                      data: {
                        type: "array",
                        items: {
                          type: "object",
                          properties: {
                            id: { type: "string" },
                            code: { type: "string", example: "PRJ-MOD-001" },
                            name: { type: "string", example: "Modjo-Batu Highway Lot 2" },
                            location: { type: "string", example: "Oromia / Modjo" },
                            timeline: {
                              type: "object",
                              properties: {
                                start: { type: "string", format: "date-time" },
                                end: { type: "string", format: "date-time" },
                              },
                            },
                            latestProgress: {
                              type: "object",
                              nullable: true,
                              properties: {
                                percentage: { type: "number", example: 68.5 },
                                status: { type: "string", example: "Asphalt concrete wearing course ongoing" },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            "401": { $ref: "#/components/responses/UnauthorizedError" },
          },
        },
      },
      "/materials": {
        get: {
          tags: ["Materials & Inventory"],
          summary: "List Materials & Depot Stock Levels",
          description:
            "Retrieves inventory commodities, ESA specifications (ES EN 197-1, ES 28), unit prices, and per-store balances.",
          parameters: [
            {
              name: "category",
              in: "query",
              required: false,
              schema: { type: "string" },
              description: "Filter by commodity category (e.g. CEMENT, AGGREGATE, REBAR)",
            },
            {
              name: "lowStock",
              in: "query",
              required: false,
              schema: { type: "boolean" },
              description: "If true, returns only materials below minimum safety reorder levels",
            },
          ],
          responses: {
            "200": {
              description: "Materials catalog and physical inventory stock.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      success: { type: "boolean", example: true },
                      count: { type: "integer", example: 15 },
                      data: { type: "array", items: { type: "object" } },
                    },
                  },
                },
              },
            },
            "401": { $ref: "#/components/responses/UnauthorizedError" },
          },
        },
      },
      "/equipment": {
        get: {
          tags: ["Plant & Equipment"],
          summary: "List Machinery Assets & Deployment",
          description:
            "Returns heavy fleet, dump trucks, excavators, batching plants, and active job site deployments.",
          parameters: [
            {
              name: "status",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["AVAILABLE", "DEPLOYED", "MAINTENANCE", "DISPOSED"] },
            },
            {
              name: "category",
              in: "query",
              required: false,
              schema: { type: "string" },
            },
          ],
          responses: {
            "200": {
              description: "Plant asset fleet telemetry and allocation.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      success: { type: "boolean", example: true },
                      count: { type: "integer", example: 24 },
                      data: { type: "array", items: { type: "object" } },
                    },
                  },
                },
              },
            },
            "401": { $ref: "#/components/responses/UnauthorizedError" },
          },
        },
      },
    },
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "API-Key (tnt_...)",
          description:
            "Enter your 48-character API token with the `Bearer ` prefix. e.g. `Bearer tnt_sec_99a8b...`",
        },
      },
      responses: {
        UnauthorizedError: {
          description: "Missing or invalid API token provided in Authorization header.",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  error: { type: "string", example: "Unauthorized: Invalid or missing API Bearer Token" },
                },
              },
            },
          },
        },
      },
    },
  };

  return NextResponse.json(openApiSpec);
}
