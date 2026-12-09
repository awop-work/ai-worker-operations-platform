# review-g1-initial-analysis-existing-hold 実行Summary

- Task: review-g1-initial-analysis-existing-hold
- Worker: slot-1
- Attempt: 06024803-f69d-4f94-9965-739bffeff80a
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-07T09:22:16.533Z

## 実行結果

指定されたRunnerコードには、保存済み結果を解析の再実行なしで再送する経路と、結果未確定時に停止する分岐がある。起動時のローカル保留条件は確認できたが、旧Runnerの実記録、VPS側の結果、サーバー側の保留解除条件は指定範囲にないため、対象案件の確定や既定の解除条件の全体像は判定できない。調査対象はHEAD 1699715a3367d5f2b5e7314d115b98911a1da718上の未コミット変更を含む作業ツリーであり、以下の行番号はその版を指す。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short（指定5ファイル）: HEADを確認。指定5ファイルはすべて未コミット変更あり。試験、外部接続、Runner操作は実施していない。

## Findings

- 報告（未検証）: 観察: analysis/transport.rs:81-94ではanalysisBindingIdのSHA-256からjournalのoperationId、taskId、executionId、resultIdを導出し、解析を呼ぶ前にSTARTEDを記録する。したがってSTARTEDだけでは解析が実際に開始・完了した証拠にはならない。
- 報告（未検証）: 観察: analysis/transport.rs:103-121, 171-190, 216-218では、結果とdraftをjournalに保存する。journalのstatus SUCCEEDEDは保存処理の終端状態であり、内側のresult.statusがSAFE_STOPPEDの場合もある。ProcessStoppedまたはproducer呼出し前のsession失効ではSAFE_STOPPED／RESULT_UNCERTAINを保存するため、この理由コードだけでは解析の実行有無を区別できない。
- 報告（未検証）: 観察: state/journal.rs:512-529とanalysis/transport.rs:120-158では、同一IDの非終端記録はDuplicateとしてUncertainを返し、再解析しない。終端記録はReplayに進むが、journal statusがSUCCEEDEDでなく、保存形式・結果ID・commandとの照合が不正な場合はUncertainとなる。有効な保存結果はdraft、結果の順に送信し、送信後NOTIFIEDにする。既にNOTIFIEDのRECEIVED結果はDUPLICATEとして送信する。
- 報告（未検証）: 観察: state/journal.rs:120-138, 512-527では、重複照合にpayloadDigest、taskId、executionId、restoreGenerationを使う。binding指定時は保存済みsessionIdの一致を省略するが、executionIdとrestoreGenerationは照合する。digestやIDの不一致は再実行ではなくエラーとなる。
- 報告（未検証）: 観察: runtime/initial_analysis.rs:227-242では、認可処理中を示すjournal隣接マーカーが存在するか、INITIAL_ANALYSISのSTARTED記録が一件でもあれば、新規claim前にlaneを停止する。マーカーはstate/journal.rs:306-331で作成・削除される。両方の障害がなく読み取りに成功することは、この起動時ゲートを通過する条件だが、これをVPS側の保留解除条件と同一視する根拠はない。
- 報告（未検証）: 観察: runtime/initial_analysis.rs:348-353ではReleaseBlocker、Uncertain、Journalエラー時にlaneを終了する。transport/initial_analysis.rs:78-105, 227-243, 298-328は、照合・送信にsessionId、runnerId、restoreGeneration、operationId、payloadDigest、resultId、projectId、repositoryId、repositoryRunnerBindingId、analysisBindingId、baseMapVersionId、baseMapRootVersion、baseSourceDigestを使用する。ローカルjournalの派生operationIdと、サーバーからclaimした送信用operationIdは別の値として扱う必要がある。
- 報告（未検証）: 提案: 実記録を読む権限のある担当者が、上記IDとgeneration、journalの外側のstatus・notificationStatus、内側のresult.status・reasonCode・draftの有無をVPS側の対応結果と照合する。NOT_NOTIFIEDは未到達の証明ではない。送信成功後に通知済み記録を保存する前に中断する余地がある（analysis/transport.rs:147-158）。
- 報告（未検証）: 未解決: 実際の旧Runner記録やプロセス停止の証拠は提供されておらず、対象の実行済み・停止済み・結果未確定を個別に判定できない。STARTED、UNKNOWN、不正・欠落した結果、世代やdigest不一致、通知成否不明の場合は、この範囲のコードだけで自動確定できない。VPS側の受理状態やサーバー側保留の自動解除条件も未確認。

## Follow-up

- 対象の旧Runnerの版と、秘密情報・生ログを除いた該当journalのID・状態、および対応するVPS側の結果状態を提示してください。サーバー側の既定解除条件を確認するには、その実装または正式要件を読取範囲に追加する必要があります。
