# decision-fix-cp-initial-analysis-guards-remaining 実行Summary

- Task: decision-fix-cp-initial-analysis-guards-remaining
- Worker: slot-1
- Attempt: 8e8fe0fa-a7d0-46f7-ba36-5d44f50208b4
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-27T15:19:51.643Z

## 実行結果

Ingress の入力検証を Project・Repository・binding、result・operation、Runner、restore generation の連続した判定に分離した。適用済みの他の判定とテストは保持した。変更前の適用済み ingress と比較すると、比較式、getter の読み取り順、短絡評価、エラーコードは維持されている。ただし、指定された原本の SHA-256 に一致するファイルを Git 履歴から特定できず、原本との完全な等価性を実証できなかった。

## 変更Path

- src/control-server/runner/initial-analysis-runner-draft-ingress.ts

## 検証

- ./node_modules/.bin/tsc -p [local path omitted] 成功。現在の Protocol ソースを隔離 scratch でコンパイル。Protocol HEAD は f438ecee2a4c303a49b51d36d91e5fccf145451b、作業ツリーに既存差分あり。
- ./node_modules/.bin/tsc -p tsconfig.initial-guards-scratch.json: 成功。隔離 scratch で対象スイートと依存先を strict コンパイル。
- npm run build:import-alias-tool && npm run rewrite:imports -- --root-dir . --out-dir dist/control-plane-tests && JITI_TSCONFIG_PATHS=false node --import ./node_modules/jiti/lib/jiti-register.mjs --test dist/control-plane-tests/tests/baseline-analysis-api/initial-analysis-runner-transport.test.js: 成功。5 pass、0 fail、0 skip。既存ケースで scope、導出 operation ID、導出 result ID の拒否と重複受信を確認。
- ./node_modules/.bin/eslint src/control-server/runner/initial-analysis-runner-draft-ingress.ts src/control-server/runner/initial-analysis-runner-transport.ts tests/baseline-analysis-api/initial-analysis-runner-transport.test.ts: 隔離 scratch で成功。
- git diff --check: 成功。

## Findings

- 報告（未検証）: 変更後 SHA-256: ingress ce62b20c57f88cc8fe9130b52ce03b1cbe2a41fee9faa4cfc7794b12b96074e5、transport 42df8d08719149909b3a92698eba7a19e587d91bcb6218fcb0525801d2d15b96、test 9593c299b47eceaffb12f05933b796458e7ba923790b7676ca738eb059e619f6。
- 報告（未検証）: 対象テストの既存の拒否・再送ケースを利用し、新規テストは追加していない。
- 報告（未検証）: Ingress 全体を確認し、局所 guard の分離に新しいファイルや抽出は不要と判断した。変更で不要になった旧経路はない。
- 報告（未検証）: 実 DB と browser の検証は契約どおり実行していない。

## Follow-up

- SHA-256 4e6eee40540492e99515a0744c4849ebcd67cbd39aa6e1796b5cbe350f705002 の ingress 原本を提示し、最終的な等価性比較を行う。
- Coordinator 側で実 DB の initial impact と browser の検証を行う。
