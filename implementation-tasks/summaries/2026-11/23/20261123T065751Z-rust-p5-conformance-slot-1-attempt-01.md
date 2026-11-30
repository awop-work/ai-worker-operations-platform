# rust-p5-conformance 実行Summary

- Task: rust-p5-conformance
- Worker: slot-1
- Attempt: 2c98cbf1-8356-4f73-bc9a-5063ee3e2db5
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-23T06:57:51.489Z

## 実行結果

隔離コピーで指定の統合検証は成功したが、conformance マニフェストの検証と旧 TS の別プロセス比較に受入条件との差があるため、最終確認は未完了。ソースは変更していない。

## 変更Path

- なし

## 検証

- node --experimental-strip-types ../../../../dev-agent-platform/runtime/awop/rust-m0-p8psou7j/p1-p6/verify-p5-integrated-snapshot.mts .: 成功。Schema 参照、生成物の再現性、8件の構造判定、Rust 通常テスト35件、共有 fixture テスト2件、npm run typecheck、npm run test:conformance、別途実行された往復テスト1件が通過。固定旧版と現行版の共通 fixture 各35件、Runner/Browser の意味ケース41件、生成された構造判定25件が一致。
- git diff --check: 成功。

## Findings

- 報告（未検証）: conformance/v1/manifest.json を検証入口が読み取る参照は見つからず、マニフェストと比較対象すべての一致は確認できない。browser-identity.jsonl と browser-work.jsonl は Rust テストで使用されるが、マニフェストの jsonl 一覧にはない。
- 報告（未検証）: tools/contracts/verify-typescript.mts は Runner/Browser の旧版と現行版を同一 Node プロセスに import しており、旧 TS を別プロセスで比較する制約を満たしていない。
- 報告（未検証）: Web／Control Plane 所有の意味 fixture 6件は consumer 側検証として記録され、今回の意味比較では実行されていない。
- 報告（未検証）: OpenAPI 生成時に、同名で内容が異なる2つの schema の一方が改名されたという警告が出た。生成物の再現性チェック自体は成功した。

## Follow-up

- マニフェストと実際の fixture・比較対象の整合を検証入口で検査し、旧 TS の Runner/Browser 比較を別プロセスで実行したうえで、同じ隔離検証を再実行する。
- Web／Control Plane 所有の6件は各 consumer の検証結果を別途確認する。
