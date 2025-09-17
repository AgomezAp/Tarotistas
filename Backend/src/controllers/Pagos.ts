import dotenv from "dotenv";
import express from "express";
import { createPaymentIntentModel } from "../models/Pagos";
import e, { Request, Response } from "express";
import Stripe from "stripe";
import sequelize from "../database/connection";
import { QueryTypes } from "sequelize";
dotenv.config();
const incrementarConsultasTarotista = async (
  tarotistaId: number
): Promise<boolean> => {
  try {
    const [results, metadata] = await sequelize.query(
      "UPDATE tarotistas SET cantidad_consultas = cantidad_consultas + 1 WHERE id = :tarotistaId",
      {
        replacements: { tarotistaId },
        type: QueryTypes.UPDATE,
      }
    );

    // En PostgreSQL, metadata contiene el número de filas afectadas
    const affectedRows = metadata as number;

    if (affectedRows > 0) {
      console.log(
        `✅ Consultas incrementadas para tarotista ID: ${tarotistaId}`
      );
      return true;
    } else {
      console.error(`❌ No se encontró tarotista con ID: ${tarotistaId}`);
      return false;
    }
  } catch (error) {
    console.error("❌ Error incrementando consultas del tarotista:", error);
    return false;
  }
};

export const createPaymentIntent = async (req: Request, res: Response) => {
  console.log("🔥 ===== PAYMENT INTENT DEBUG =====");
  console.log("📨 RAW BODY:", JSON.stringify(req.body, null, 2));
  console.log("📨 TYPE OF BODY:", typeof req.body);
  console.log("📨 BODY KEYS:", Object.keys(req.body || {}));

  try {
    const { items, customerInfo,metadata } = req.body;
    console.log("🏷️ METADATA received:", metadata);
    console.log("📦 ITEMS received:", items);
    console.log("📦 ITEMS type:", typeof items);
    console.log("📦 ITEMS is array:", Array.isArray(items));

    console.log("👤 CUSTOMER INFO received:", customerInfo);
    console.log("👤 CUSTOMER INFO type:", typeof customerInfo);
    console.log("👤 CUSTOMER INFO keys:", Object.keys(customerInfo || {}));

    // ✅ DEBUGGING ESPECÍFICO DE CADA CAMPO
    console.log("🔍 customerInfo.name:", customerInfo?.name);
    console.log("🔍 customerInfo.email:", customerInfo?.email);
    console.log("🔍 customerInfo.phone:", customerInfo?.phone);
    console.log("🔍 name exists?", !!customerInfo?.name);
    console.log("🔍 email exists?", !!customerInfo?.email);
    console.log("🔍 phone exists?", !!customerInfo?.phone);

    // Validar que los datos del cliente estén presentes
    if (!customerInfo) {
      console.log("❌ NO customerInfo");
      return res.status(400).json({ error: "No customer info provided" });
    }

    if (!customerInfo.email) {
      console.log("❌ NO email");
      return res.status(400).json({ error: "Email is required" });
    }

    if (!customerInfo.name) {
      console.log("❌ NO name");
      return res.status(400).json({ error: "Name is required" });
    }

    if (!customerInfo.phone) {
      console.log("❌ NO phone");
      return res.status(400).json({ error: "Phone is required" });
    }

    console.log("✅ Validation passed, calling model...");

    const paymentIntent = await createPaymentIntentModel(items, customerInfo,metadata);

    console.log("✅ PaymentIntent created:", paymentIntent.id);
    console.log("✅ Client secret:", paymentIntent.client_secret);

    res.json({ clientSecret: paymentIntent.client_secret });
  } catch (error: any) {
    console.error("❌ Stripe error details:", error);
    console.error("❌ Error message:", error.message);
    console.error("❌ Error stack:", error.stack);
    res.status(500).json({
      error: "An error occurred while creating the payment intent",
      details: error.message,
    });
  }
};
export const createCheckoutSession = async (req: Request, res: Response) => {
  try {
    const { items, tarotistaId } = req.body;
    const stripe = new Stripe(process.env.SECRET_KEY!);

    if (!tarotistaId || isNaN(Number(tarotistaId))) {
      return res.status(400).json({ error: "Valid tarotista ID is required" });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: items.map((item: any) => ({
        price_data: {
          currency: "EUR",
          product_data: {
            name: item.name || "Product",
          },
          unit_amount: item.amount,
        },
        quantity: item.quantity || 1,
      })),
      mode: "payment",
      customer_creation: "always",
      billing_address_collection: "required",
      phone_number_collection: {
        enabled: true,
      },
      metadata: {
        tarotistaId: tarotistaId.toString(),
      },
      success_url: `${
        process.env.CLIENT_URL || "http://localhost:4200"
      }/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.CLIENT_URL || "http://localhost:4200"}/cancel`,
    });

    res.json({ url: session.url });
  } catch (error) {
    console.error("Error creating checkout session:", error);
    res.status(500).send({ error: "Failed to create checkout session" });
  }
};
export const handleWebhook = async (
  req: express.Request,
  res: express.Response
) => {
  const stripe = new Stripe(process.env.SECRET_KEY!);
  const signature = req.headers["stripe-signature"] as string;

  try {
    const event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      process.env.WEBHOOK_SECRET!
    );

    if (event.type === "payment_intent.succeeded") {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      console.log(`✅ Payment succeeded: ${paymentIntent.id}`);

      const tarotistaId = paymentIntent.metadata?.tarotistaId;

      if (tarotistaId && !isNaN(Number(tarotistaId))) {
        console.log(
          `📊 Incrementando consultas para tarotista ID: ${tarotistaId}`
        );
        const incrementoExitoso = await incrementarConsultasTarotista(
          Number(tarotistaId)
        );

        if (incrementoExitoso) {
          console.log(
            `✅ Consultas incrementadas exitosamente para tarotista ${tarotistaId}`
          );
        } else {
          console.error(
            `❌ Error incrementando consultas para tarotista ${tarotistaId}`
          );
        }
      } else {
        console.error(
          "❌ No se encontró tarotistaId en metadata del payment intent"
        );
      }
    } else if (event.type === "payment_intent.payment_failed") {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      console.log(`❌ Payment failed: ${paymentIntent.id}`);
    } else if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      console.log(`✅ Checkout session completed: ${session.id}`);

      const tarotistaId = session.metadata?.tarotistaId;

      if (tarotistaId && !isNaN(Number(tarotistaId))) {
        console.log(
          `📊 Incrementando consultas para tarotista ID: ${tarotistaId}`
        );
        const incrementoExitoso = await incrementarConsultasTarotista(
          Number(tarotistaId)
        );

        if (incrementoExitoso) {
          console.log(
            `✅ Consultas incrementadas exitosamente para tarotista ${tarotistaId}`
          );
        } else {
          console.error(
            `❌ Error incrementando consultas para tarotista ${tarotistaId}`
          );
        }
      } else {
        console.error(
          "❌ No se encontró tarotistaId en metadata de la session"
        );
      }
    }

    res.json({ received: true });
  } catch (err: any) {
    console.error(`❌ Webhook Error: ${err.message}`);
    res.status(400).send(`Webhook Error: ${err.message}`);
  }
};
export const incrementarConsultasManual = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id || isNaN(Number(id))) {
      return res.status(400).json({
        error: 'ID de tarotista inválido'
      });
    }

    // 🔥 VERIFICAR QUE EL TAROTISTA EXISTE CON SEQUELIZE
    const [tarotistas] = await sequelize.query(
      'SELECT id, cantidad_consultas FROM tarotistas WHERE id = :id',
      {
        replacements: { id },
        type: QueryTypes.SELECT
      }
    );

    if (!tarotistas) {
      return res.status(404).json({
        error: 'Tarotista no encontrado'
      });
    }

    // Incrementar las consultas
    const incrementoExitoso = await incrementarConsultasTarotista(Number(id));

    if (!incrementoExitoso) {
      return res.status(500).json({
        error: 'No se pudo incrementar las consultas'
      });
    }

    // 🔥 OBTENER LOS DATOS ACTUALIZADOS CON SEQUELIZE
    const [tarotistaActualizado] = await sequelize.query(
      'SELECT * FROM tarotistas WHERE id = :id',
      {
        replacements: { id },
        type: QueryTypes.SELECT
      }
    ) as any[];

    res.status(200).json({
      message: 'Consultas incrementadas exitosamente',
      tarotista: tarotistaActualizado,
      nuevaCantidadConsultas: tarotistaActualizado.cantidad_consultas
    });

  } catch (error) {
    console.error('❌ Error incrementando consultas:', error);
    res.status(500).json({
      error: 'Error interno del servidor al incrementar consultas'
    });
  }
};