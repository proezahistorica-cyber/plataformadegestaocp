import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import {
  addCustomFinalInternalOrderStatus,
  removeCustomFinalInternalOrderStatus,
} from "@/lib/order-internal-status/custom-options";
import {
  getCustomFinalInternalOrderStatuses,
} from "@/lib/order-internal-status/custom-options";
import { getInternalOrderStatusOptions } from "@/lib/order-internal-status/options";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const [options, customFinal] = await Promise.all([
    getInternalOrderStatusOptions(),
    getCustomFinalInternalOrderStatuses(),
  ]);
  return NextResponse.json({ options, customFinal });
}

const addSchema = z.object({
  label: z.string().min(2).max(80),
});

const removeSchema = z.object({
  id: z.string().min(1).max(64),
});

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  let body: z.infer<typeof addSchema>;
  try {
    body = addSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Nome inválido." }, { status: 400 });
  }

  try {
    await addCustomFinalInternalOrderStatus(body.label);
    const [options, customFinal] = await Promise.all([
      getInternalOrderStatusOptions(),
      getCustomFinalInternalOrderStatuses(),
    ]);
    return NextResponse.json({ customFinal, options });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (message === "DUPLICATE") {
      return NextResponse.json(
        { error: "Já existe um estado com esse nome." },
        { status: 409 },
      );
    }
    if (message === "FIREBASE_NOT_CONFIGURED") {
      return NextResponse.json(
        { error: "Firebase não configurado no servidor." },
        { status: 503 },
      );
    }
    throw err;
  }
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  let body: z.infer<typeof removeSchema>;
  try {
    body = removeSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  try {
    await removeCustomFinalInternalOrderStatus(body.id);
    const [options, customFinal] = await Promise.all([
      getInternalOrderStatusOptions(),
      getCustomFinalInternalOrderStatuses(),
    ]);
    return NextResponse.json({ customFinal, options });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (message === "FIREBASE_NOT_CONFIGURED") {
      return NextResponse.json(
        { error: "Firebase não configurado no servidor." },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: "Não foi possível remover." }, { status: 400 });
  }
}