import {expect} from "chai";
import {EventEmitter} from "events";

import serverLinks from "../../../server/plugins/irc-events/server-links";
import {MessageType} from "../../../shared/types/msg";

class FakeChan {
	pushed: any[] = [];

	pushMessage(_client: any, msg: any, _increment: boolean) {
		this.pushed.push(msg);
	}
}

function setup() {
	const irc = new EventEmitter() as any;
	const lobby = new FakeChan();
	const network = {
		getLobby: () => lobby,
	} as any;
	const client = {} as any;

	serverLinks.call(client, irc, network);

	return {irc, lobby};
}

describe("server-links plugin", function () {
	it("displays information for a single server", function () {
		const {irc, lobby} = setup();

		irc.emit("server links", {
			links: [
				{
					address: "irc.example.net",
					access_via: "hub.example.net",
					hops: 1,
					description: "Example IRC Server",
				},
			],
		});

		expect(lobby.pushed).to.have.lengthOf(1);
		expect(lobby.pushed[0].type).to.equal(MessageType.MONOSPACE_BLOCK);
		expect(lobby.pushed[0].command).to.equal("links");
		expect(lobby.pushed[0].text).to.contain("irc.example.net");
		expect(lobby.pushed[0].text).to.contain("hub.example.net");
		expect(lobby.pushed[0].text).to.contain("Example IRC Server");
		expect(lobby.pushed[0].text).to.contain("(1 hop) via hub.example.net");
	});

	it("displays multiple servers in one message", function () {
		const {irc, lobby} = setup();

		irc.emit("server links", {
			links: [
				{
					address: "server1.example.net",
					access_via: "hub.example.net",
					hops: 1,
					description: "First server",
				},
				{
					address: "server2.example.net",
					access_via: "hub.example.net",
					hops: 2,
					description: "Second server",
				},
			],
		});

		expect(lobby.pushed).to.have.lengthOf(1);
		expect(lobby.pushed[0].text).to.contain("server1.example.net");
		expect(lobby.pushed[0].text).to.contain("server2.example.net");
		expect(lobby.pushed[0].text).to.contain("First server");
		expect(lobby.pushed[0].text).to.contain("Second server");
		expect(lobby.pushed[0].text.split("\n")).to.have.lengthOf(2);
		expect(lobby.pushed[0].text).to.contain("(1 hop)");
		expect(lobby.pushed[0].text).to.contain("(2 hops)");
	});

	it("does not display an empty server list", function () {
		const {irc, lobby} = setup();

		irc.emit("server links", {links: []});

		expect(lobby.pushed).to.have.lengthOf(0);
	});

	it("handles a response without server entries", function () {
		const {irc, lobby} = setup();

		irc.emit("server links", {});

		expect(lobby.pushed).to.have.lengthOf(0);
	});
});
