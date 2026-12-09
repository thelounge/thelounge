import Msg from "../../models/msg";
import {IrcEventHandler} from "../../client";
import {MessageType} from "../../../shared/types/msg";

export default <IrcEventHandler>function (irc, network) {
	const client = this;

	irc.on("server links", function (data) {
		if (!data.links?.length) {
			return;
		}

		const text = data.links
			.map(
				(link) =>
					`${link.address} (${link.hops} ${link.hops === 1 ? "hop" : "hops"}) via ${
						link.access_via
					}: ${link.description}`
			)
			.join("\n");

		const msg = new Msg({
			type: MessageType.MONOSPACE_BLOCK,
			command: "links",
			text,
		});

		network.getLobby().pushMessage(client, msg, true);
	});
};
