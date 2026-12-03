# verify-ordinary-issued-workflows-dec03q 実行Summary

- Task: verify-ordinary-issued-workflows-dec03q
- Worker: slot-2
- Attempt: 7fc2189d-79fd-476f-b21b-544f716abb8e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-03T06:06:39.565Z

## 実行結果

固定出力の通常Web自己受領15条件を照合した結果、保存された命令では旧・Rustとも版と種別は省略されていませんでした。変更した発行済み命令104条件では、IMPLEMENTATIONのcommandVersion省略とcommandKind省略の2条件だけを旧版が受理しました。

## 変更Path

- なし

## 検証

- python3 [local path omitted] 成功（終了コード0）。15条件のキーと順序が一致。HTTP応答は旧・Rustとも200が10条件、旧503・Rust 409が5条件。200の各条件では双方ともworkflow、outbox、executionを各1件保存し、失敗条件では保存前後に変化なし。保存された10件ずつのcommandVersionは1、commandKindは対象種別と一致し、traceとoutboxのcommandId・operationIdも一致。EXPLOREでは命令内commandIdもtraceと一致。保存payloadはIMPLEMENTATIONのlease期限を除いて一致。104条件のうち旧版のみ受理したのはIMPLEMENTATIONのcommandVersion省略とcommandKind省略。

## Findings

- 報告（未検証）: 通常生成では旧版が省略入力を補完して版・種別を保存し、Rustも両項目を生成する。したがって、発行済み命令を後から変更して項目を省略した2条件の受理差は、通常保存時の項目欠落を示さない。
- 報告（未検証）: 保存payload比較ではIMPLEMENTATIONのlease.expiresAtに差があり、検証スクリプトはこの値を除いて比較している。

## Follow-up

- なし
