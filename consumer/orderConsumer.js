import amqp from "amqplib";

const QUEUE_NAME = "order-placed";

const consumeMessages = async () => {

    try {

        const connection = await amqp.connect(
            "amqp://localhost"
        );

        const channel = await connection.createChannel();

        await channel.assertQueue(QUEUE_NAME);

        console.log("Waiting for messages...");

        channel.consume(QUEUE_NAME, (message) => {

            const data = JSON.parse(
                message.content.toString()
            );

            console.log("Received Order Event:");

            console.log(data);

            channel.ack(message);

        });

    } catch (error) {

        console.log(error);

    }

};

consumeMessages();