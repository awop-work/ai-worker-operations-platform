# g2-protocol-legacy-contract-coverage 実行Summary

- Task: g2-protocol-legacy-contract-coverage
- Worker: slot-2
- Attempt: e1f9d80d-1ad8-40e8-8676-cff51380161c
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-12-05T06:35:28.812Z

## 実行結果

既存の Rust conformance テストは成功したが、以前の「直接対応しない旧宣言 33 件」の対象一覧が提示されていないため、全件の照合と残件の確定には至っていない。集計値は変更していない。ファイルの編集は行っていない。

## 変更Path

- なし

## 検証

- cargo test --locked --offline -p awop-protocol --test conformance established_: 成功。established_shared_fixtures と established_runner_and_browser_fixtures の 2 件が通過し、1 件は selector により除外された。
- git diff --check: 成功。

## Findings

- 報告（未検証）: 照合済みの assertion: 旧「initial-analysis progress parser requires a safe reason only for failure」の FAILED で reasonCode が欠落した入力と、ANALYZING に reasonCode を付けた入力は、それぞれ runner.jsonl の initial-progress-failed-missing-reason、initial-progress-reason-on-success で拒否が検証された。同じ旧宣言の不正な reasonCode と未知の phase は、この二つの fixture だけでは網羅されない。
- 報告（未検証）: 照合済みの assertion: 旧「proposal refuses unknown fields, path-derived identity, duplicate relationship and missing nonce」の重複 relationship は runner.jsonl の initial-impact-duplicate-relationship で拒否が検証された。同じ宣言の未知フィールド、path-derived identity、空 nonce は、この fixture だけでは網羅されない。
- 報告（未検証）: TypeScript 固有の対象外: 旧「proposal rejects accessor without invoking it」の accessor 実行有無や、旧「public Taskless Supervisor contract freezes a closed proposal」の Object.isFrozen は JavaScript オブジェクトの挙動であり、JSON fixture を受ける Rust conformance からは検証できない。
- 報告（未検証）: 未照合の例: 旧「initial-analysis progress parser rejects invalid identity and sequence」は複数の不正 ID、負数、最大安全整数超過を含み、確認した initial-progress fixture には対応入力がない。旧「initial-analysis progress parser rejects extra fields and fixes replay identity」の比較結果 replay/new と逆順拒否も、確認した fixture には含まれない。
- 報告（未検証）: conformance.rs の established_shared_fixtures は common.jsonl と operation-identity.jsonl の 35 行を比較し、established_runner_and_browser_fixtures は runner.jsonl と browser.jsonl について構造 25 件、Protocol の意味検証 41 件を確認する。Web または CP 所有の 6 行は意味検証から除外される。
- 報告（未検証）: 確認した範囲では許容・拒否、出力、serialization、state の具体的な挙動差は確認していない。全旧 assertion の差異がないことを意味するものではない。

## Follow-up

- 以前の 33 件の旧テスト宣言名と、その分類根拠または migration plan section 11.1 の該当資料を提供してください。対象一覧との照合後に、残る各 assertion を確定できます。
