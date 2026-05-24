import amqp from "amqplib";

let channel;

const QUEUE_NAME = "order-placed";

const connectRabbitMQ = async () => {

    try {

        const connection = await amqp.connect(
            "amqp://localhost"
        );

        channel = await connection.createChannel();

        await channel.assertQueue(QUEUE_NAME);

        console.log("RabbitMQ Connected");

    } catch (error) {

        console.log(error);

    }

};

export {
    connectRabbitMQ,
    channel,
    QUEUE_NAME
};