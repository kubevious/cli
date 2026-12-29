import 'mocha';
import should = require('should');

import { InputSourceExtractor } from '../src/input/input-source-extractor';
import { ManifestPackage } from '../src/manifests/manifest-package';
import { ManifestLoader } from '../src/manifests/manifests-loader';
import { logger } from './utils/logger';

describe('ManifestLoader', function() {
    function loadConfigMap(data: string) {
        const manifests = new ManifestPackage(logger);
        const extractor = new InputSourceExtractor(logger, { ignorePatterns: [] });
        const loader = new ManifestLoader(logger, manifests, extractor);
        const source = manifests.getSource('file', 'configmap.yaml', null);
        const [manifest] = loader.parseContents(source, 'configmap.yaml', `apiVersion: v1
kind: ConfigMap
metadata:
  name: example
data:
${data}`);
        return manifest.config.data;
    }

    it('preserves plain hex values larger than uint64 as strings', function() {
        const data = loadConfigMap(`  FOO: 0xABCDABCDABCDABCDABCDABCDABCDABCD
  overflow: 0x10000000000000000
  padded: 0x0001aBcDef0000000000`);

        should(data.FOO).equal('0xABCDABCDABCDABCDABCDABCDABCDABCD');
        should(data.overflow).equal('0x10000000000000000');
        should(data.padded).equal('0x0001aBcDef0000000000');
    });

    it('keeps in-range hex values numeric and respects quotes and explicit tags', function() {
        const data = loadConfigMap(`  max: 0xffffffffffffffff
  padded: 0x000000000000000001
  quoted: "0xabcd"
  tagged: !!int 0x10000000000000000
  decimal: 1234`);

        should(data.max).be.a.Number();
        should(data.padded).equal(1);
        should(data.quoted).equal('0xabcd');
        should(data.tagged).be.a.Number();
        should(data.decimal).equal(1234);
    });
});
