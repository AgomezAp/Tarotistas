import { Request, Response } from 'express';
import { json, Op, Sequelize } from 'sequelize';
export const enviarMensaje = async (req: Request, res: Response): Promise<any> => {
    try {
        const {  phoneNumberCliente, phoneNumberMaestro, nombreDelCliente, message } = req.body;
        // Validar que todos los campos requeridos estén presentes
        if (!phoneNumberCliente || !phoneNumberMaestro || !nombreDelCliente || !message) {
            return res.status(400).json({ error: 'Todos los campos son obligatorios.' });
        }
        const mensajeEnviado = await funEnviarMensaje(phoneNumberCliente, phoneNumberMaestro, nombreDelCliente, message);
        return res.status(200).json(mensajeEnviado);
    } catch (error) {
        console.error('Error al enviar el mensaje:', error);
        return res.status(500).json({ error: 'Error interno del servidor.' });
    }
}

export const funEnviarMensaje = async(phoneNumberCliente: string, phoneNumberMaestro: string, nombreDelCliente: string, message: string): Promise<any> => {
    const apiResponse = await fetch(`${process.env.SERVER_MENSAJERIA}/api/messages/CrearMensaje`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Origin': '181.129.218.198'
        },
        body: JSON.stringify({
            sessionId: '1234',  
            phoneNumberCliente,
            phoneNumberMaestro,
            nombreDelCliente,
            message
        })
    });
    console.log(apiResponse)
    if (!apiResponse.ok) {
        const errorResponse = await apiResponse.text();
        throw new Error('Error al enviar el mensaje.');
    }
    const apiResult = await apiResponse.json();

    const mensajeEnviado = {
        sessionId: "1234",
        to: phoneNumberCliente,
        from: phoneNumberMaestro,
        nombreDelCliente,
        message,
        status: 'Mensaje enviado correctamente'
    };
    return apiResult
}