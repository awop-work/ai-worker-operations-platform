# cp-parity-dashboard-local 実行Summary

- Task: cp-parity-dashboard-local
- Worker: slot-1
- Attempt: f4af0f7a-2d3b-4e9c-ad4c-4b296f5e8232
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-26T11:54:18.995Z

## 実行結果

固定旧版と現行 Rust の Dashboard／Task 詳細の一部を読み取り専用で比較した。確定差として報告できるものは確認できなかった。C2・C5・C7 の該当 fixture 全体と認可境界の照合は未完了。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d945574c212d03804845a25b5774eaf7e9a23f^{commit}: 固定旧版の commit がローカルに存在することを確認。
- git show、rg、sed による読み取り比較: Task Group、Runner、Evidence、Draft PR の読み取りを部分的に比較。ファイルや DB を変更する試験は実行していない。

## Findings

- 報告（未検証）: 観察: 表示 binding のない旧 Task Group は、固定旧版の src/control-server/persistence/project-dashboard-read-model-mapping.ts と現行 crates/awop-control-plane/src/browser_dashboard.rs の双方で、Task Group ID を表示名として返す。これは確定差ではない。
- 報告（未検証）: 未確認: 該当 fixture を用いた旧版と Rust の応答比較、C2・C5・C7 の全対象、認可および保存データの読み取りの網羅的な照合。

## Follow-up

- 指定範囲内の該当 fixture と各認可条件について比較を続け、差が見つかった場合は発生条件と再現試験を示す。
