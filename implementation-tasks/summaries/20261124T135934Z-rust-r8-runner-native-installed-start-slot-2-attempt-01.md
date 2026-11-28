# rust-r8-runner-native-installed-start 実行Summary

- Task: rust-r8-runner-native-installed-start
- Worker: slot-2
- Attempt: db48dcfd-d5f7-4c67-85c2-fcc8e48bf641
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-24T13:59:34.541Z

## 実行結果

旧 start 経路と参照候補を調査しましたが、Rust への移行は未実装です。製品コードは変更していません。

## 変更Path

- なし

## 検証

- cargo +stable test --offline --locked -p awop-runner installation::: 成功。ただし対象テストは 0 件で、受入条件の検証にはなっていません。
- cargo +stable fmt --all -- --check: 成功。
- git diff --check: 成功。

## Findings

- 報告（未検証）: 旧実装は launchd の状態と記録済み PID の消滅を確認してから再起動し、停止未確認時は .stopping の PID を保持します。
- 報告（未検証）: 参照候補には plist の生成がありますが、停止確認や CLI リンク登録は含まれていません。
- 報告（未検証）: Rust registration 成功後の callback は引き続き旧実装へ委譲しています。

## Follow-up

- 検証済みインストールに対する native start、既存 CLI リンクの扱い、および使い捨て home と fake launchctl を使った境界テストを実装する必要があります。
