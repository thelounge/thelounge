import {expect} from "chai";
import {EventEmitter} from "events";

import whois from "../../../server/plugins/irc-events/whois";
import Chan from "../../../server/models/chan";
import {ChanType} from "../../../shared/types/chan";
import util from "../../util";

function setup() {
	const irc = new EventEmitter() as any;
	const network = util.createNetwork();
	const client = util.createClient() as any;
	const messages: any[] = [];

	client.on("msg", (data: any) => messages.push(data));
	client.attachedClients = {};
	client.idMsg = 1;
	client.idChan = 100;
	client.messageStorage = [];

	client.createChannel = (attr: Partial<Chan>) => {
		const chan = new Chan(attr);
		chan.id = client.idChan++;
		chan.loadMessages = () => undefined;

		return chan;
	};

	client.save = () => undefined;

	whois.call(client, irc, network as any);

	return {irc, network, messages};
}

describe("whois plugin", function () {
	it("ignores unsolicited whowas replies missing a nick", function () {
		const {irc, network, messages} = setup();
		const channelCount = network.channels.length;

		expect(() => {
			irc.emit("whowas", {whowas: [{}]});
		}).to.not.throw();
		expect(network.channels).to.have.lengthOf(channelCount);
		expect(messages).to.have.lengthOf(0);
	});

	it("ignores unsolicited whowas errors missing a nick", function () {
		const {irc, network, messages} = setup();
		const channelCount = network.channels.length;

		expect(() => {
			irc.emit("whowas", {error: "no_such_nick", whowas: [{}]});
		}).to.not.throw();
		expect(network.channels).to.have.lengthOf(channelCount);
		expect(messages).to.have.lengthOf(0);
	});

	it("displays whowas replies with a nick", function () {
		const {irc, network, messages} = setup();

		expect(() => {
			irc.emit("whowas", {
				nick: "offline-user",
				ident: "user",
				hostname: "example.com",
				real_name: "Offline User",
				whowas: [],
			});
		}).to.not.throw();

		const query = network.getChannel("offline-user");

		expect(query?.type).to.equal(ChanType.QUERY);
		expect(messages).to.have.lengthOf(1);
		expect(messages[0].chan).to.equal(query?.id);
		expect(messages[0].msg.whois.nick).to.equal("offline-user");
	});

	it("routes whowas errors with a nick to the lobby", function () {
		const {irc, network, messages} = setup();
		const lobby = network.getLobby();

		expect(() => {
			irc.emit("whowas", {
				nick: "missing-user",
				error: "no_such_nick",
				whowas: [],
			});
		}).to.not.throw();

		expect(network.getChannel("missing-user")).to.equal(undefined);
		expect(messages).to.have.lengthOf(1);
		expect(messages[0].chan).to.equal(lobby.id);
		expect(messages[0].msg.text).to.equal("No such nick: missing-user");
	});
});
