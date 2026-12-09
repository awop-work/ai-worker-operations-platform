# g2-protocol-legacy-contract-coverage 実行Summary

- Task: g2-protocol-legacy-contract-coverage
- Worker: slot-1
- Attempt: 078d60ec-f246-4824-9e9e-384076d591fb
- Outcome: completed
- Execution Repository: protocol
- Updated At: 2026-12-05T07:56:11.242Z

## 実行結果

指定された2ファイルの旧TypeScriptテストと現在のRust JSON動作を比較し、実行した条件に不一致はありませんでした。リポジトリ内のファイルは変更していません。

## 変更Path

- なし

## 検証

- cargo run --locked --offline -j 2 --manifest-path [local path omitted] --target-dir [local path omitted] --quiet: 成功。既存プローブを実行し、Progressの3通常phase、不正identity、負数・安全整数範囲外、未知phase、追加field、同一phaseでのsequence増加、Proposalの正常値・追加taskId・空nonce・path identity、digestの順序・入力変更・root field除外を確認。lone surrogateはserde JSON解析で拒否。
- cargo run --locked --offline -j 2 --manifest-path [local path omitted] --target-dir [local path omitted] --quiet --bin g2_supplement: 成功。一時領域の補助バイナリで、FAILEDと正しいreasonの受理、reason欠落・不正reason・非FAILEDでのreasonを拒否、replayと次phaseを受理、同一sequenceでのphase変更とstaleを拒否、重複relationshipを拒否、digestのroot除外とnested field包含、構文不正JSONの解析拒否を確認。

## Findings

- 報告（未検証）: Coordinatorから提供された証拠では、Git 11c5bc6の対象TypeScriptテスト10件は全件成功。今回実行した対応するRust JSON条件に不一致はありません。
- 報告（未検証）: freeze、accessor、Proxy、sparse arrayはTypeScriptのオブジェクト固有の条件として扱い、Rust JSONの不足には数えていません。
- 報告（未検証）: 不正JSONの拒否はserde_jsonの解析境界で確認しました。実際のconsumerがその境界を使うかは、この2ファイルの範囲では判断できません。
- 報告（未検証）: 既存のRust selectorは再実行していません。以前の実行結果の詳細は今回の入力に含まれていません。

## Follow-up

- なし
