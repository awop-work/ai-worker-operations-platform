# control-supervisor-initial-evidence-review-20261109 実行Summary

- Task: control-supervisor-initial-evidence-review-20261109
- Worker: slot-1
- Attempt: 421303e1-05dc-4660-967a-a98b9b3072cc
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-09T13:23:01.987Z

## 実行結果

候補差分のレビューで、変更による具体的な挙動・認可回帰は確認されませんでした。実 DB と統合動作は未検証です。

## 変更Path

- なし

## 検証

- shasum -a 256（指定された現行 source、candidate patch、candidate source）: 3 件とも契約に指定された SHA-256 と一致。
- diff -u（現行 source と candidate source）: source の差分は指定 patch の guard 変更と一致。
- テスト・DB 操作: 契約に従い実行していません。旧コードで拡張 unit test が通過し、候補で関連する in-process test 21 件が通過したという Coordinator 報告は独立検証していません。

## Findings

- 報告（未検証）: 観察: src/control-server/request/supervisor/supervisor-proposal-validation-core.ts:967 の候補は、Evidence と Map の Project、ownership、Task／Contract の null、状態、両 restore generation、Map ID、許可 Repository、Map kind、CURRENT、正の安全整数 version、40 桁 hexadecimal commit の条件を維持しています。versionNumber は安全整数と確認した後なので、元の > 0 と候補の <= 0 による拒否は同値です。
- 報告（未検証）: 観察: 同関数の先行する property read と allowedRepositories の評価、後続 guard の property read、短絡順序は維持されています。read は own data property のみを取得します。条件の分割による評価順序の回帰は確認されませんでした。
- 報告（未検証）: 観察: 同ファイル:918 と :1354 では参照の Project・ID・重複を検査し、Contract 不在の初期解析 Evidence の例外を CONTRACT_DRAFT に限定しています。requirements/03-request-contract.md:86 の Current Map・Project・generation・Repository 許可と Task／Execution の Contract 境界、および D1 ticket の Project／Contract／current-version 検査に沿った既存条件は変更されていません。
- 報告（未検証）: 観察: patch の tests/unit/awop-04-03-d1-supervisor-routing-validation.test.ts:425 への追加は各 guard の代表的な不一致を拒否することを確認します。ただし outcome のみを検査し、拒否理由や property-read／短絡順序、全ての境界値を直接検証するものではありません。これらの同値性は静的比較に基づきます。
- 報告（未検証）: 未確認: requester-runner-supervisor-result-ingress.ts:257 では snapshot を取得し、同:272 で strict async validation を保存前に呼びます。ただし実際の production snapshot／reference reader による現在権限・Current Map の再取得、保存との競合、および実 DB の transaction 動作は、指定範囲と実行禁止条件のため検証していません。

## Follow-up

- 最終 grouped stage で、専用 test DB を用いて実際の snapshot／reference reader、権限失効・Map 更新・restore generation 変更と保存の競合を検証してください。
