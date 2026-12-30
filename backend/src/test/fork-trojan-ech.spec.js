import { expect } from 'chai';
import ProxyUtils from '../core/proxy-utils';

function parseOne(line) {
    const proxies = ProxyUtils.parse(line);
    expect(proxies).to.have.lengthOf(1);
    return proxies[0];
}

function produceExternal(target, proxy) {
    return ProxyUtils.produce([proxy], target);
}

describe('Fork Trojan ECH preservation', function () {
    it('parses Trojan URIs with ECH DNS sidecar fields', function () {
        const proxy = parseOne(
            'trojan://trojan-pass@trojan.example.com:443?ech=cloudflare-ech.com%2Bhttps%3A%2F%2Fdoh.pub%2Fdns-query#Trojan%20ECH',
        );

        expect(proxy._echConfigList).to.equal(
            'cloudflare-ech.com+https://doh.pub/dns-query',
        );
        expect(proxy['ech-opts']).to.deep.equal({
            enable: true,
            _dns: 'https://doh.pub/dns-query',
            'query-server-name': 'cloudflare-ech.com',
        });
    });

    it('preserves Trojan ECH fields in URI output', function () {
        const output = produceExternal('URI', {
            type: 'trojan',
            name: 'URI Trojan ECH',
            server: 'trojan.example.com',
            port: 443,
            password: 'secret',
            tls: true,
            sni: 'sni.example.com',
            'ech-opts': {
                enable: true,
                _dns: 'https://doh.pub/dns-query',
                'query-server-name': 'cloudflare-ech.com',
            },
        });

        expect(output).to.equal(
            'trojan://secret@trojan.example.com:443?sni=sni.example.com&ech=cloudflare-ech.com%2Bhttps%3A%2F%2Fdoh.pub%2Fdns-query#URI%20Trojan%20ECH',
        );
        const reparsed = ProxyUtils.parse(output)[0];
        expect(reparsed['ech-opts']).to.deep.equal({
            enable: true,
            _dns: 'https://doh.pub/dns-query',
            'query-server-name': 'cloudflare-ech.com',
        });
    });
});
