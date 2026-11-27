# rust-p5-conformance 実行Summary

- Task: rust-p5-conformance
- Worker: slot-1
- Attempt: 12a43326-7506-4b02-a6be-d2b4bbe1aa7b
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-11-23T07:32:15.895Z

## 実行結果

現行 checkout の隔離コピーで指定の統合検証が成功しました。固定 Web parser の5件と Control Plane parser の1件、旧 TS との fixture 比較、生成物の再現性、Rust と TypeScript の検証、および保存形式の往復テストを確認しました。ソースは変更していません。

## 変更Path

- なし

## 検証

- node --experimental-strip-types ../../../../dev-agent-platform/runtime/awop/rust-m0-p8psou7j/p1-p6/verify-p5-integrated-snapshot.mts . ../awop-web ../awop-control-plane: 成功（終了コード 0）。Web 5件、Control Plane 1件が固定 parser と一致。manifest は fixture 6ファイルと一致し、旧 TS と現行 checkout それぞれに対する35 fixture、41 semantic cases、25 structural verdicts が一致。Rust 単体34件と共有 fixture 2件が成功し、通常実行で ignored の往復テストも後続の明示実行で成功。npm run typecheck と npm run test:conformance も成功。
- git diff --check: 成功（終了コード 0）。

## Findings

- 報告（未検証）: 生成時に同名で内容の異なる2つの schema について task.schema-2 への自動改名警告が出た。生成物の再現性チェックは成功した。
- 報告（未検証）: 検証前から未コミット変更が存在した。今回の作業では変更していない。

## Follow-up

- なし
