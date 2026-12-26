import { requireRole } from "@/lib/auth";
import { jsonError } from "@/lib/api";
import { readClaimContractReserve } from "@/lib/claim-reserve";

export async function GET(request: Request) {
  try {
    await requireRole(request, ["SUPER_ADMIN"]);
    return Response.json(await readClaimContractReserve(), {
      headers: { "Cache-Control": "no-store" }
    });
  } catch (error) {
    return jsonError(error);
  }
}
