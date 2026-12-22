# AWOP-17-16-C4 実行Summary

- Worker: Coordinator
- Attempt: 02
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-22T02:43:24Z

## 実行結果

通常のRunnerの増分解析とControl Planeの公開処理をローカルHTTPSで接続した。手動の版確定を挟んでも新しい版で再解析でき、版3の履歴に反映した。

## 変更Path

対象はRunnerのinstalled_finalizer、Control Planeのrunner_incremental_mapと履歴API、固定したProtocol a45270b7bdcc。合成データと結合用コードは試験用コピーに限定した。

## 検証

専用PostgreSQLでの受領、検証、ドラフトPR結果と統合の記録に、ローカルGitで作った2コミットの実際の識別子を使用した。統合の再照会が成功した。通常のProductionクライアントからマップを2回取得し、直後に別の確定を入れた。最初の公開は409、再取得2回と次の公開は200だった。公開時に変更したlib.rsと隣接するutil.rsの両方を検出した。履歴APIで版1と版3のパス、関数、読み込み、呼び出し、別リポジトリの関係を確認した。

## Findings

旧い案だけをVERIFICATION_STALEとし、証跡がない場合はINTEGRATION_UNCONFIRMEDとした。専用DBの既存試験でも同時公開の成功は1件のみ。保存失敗時の完了、後続の依存解放、予約解放を確認した。初回の結合では、試験用の認証データがRunnerの形式検査に合わなかった。合成データの形式だけを直して再実行した。

## Follow-up

外部Gitの操作と実端末の起動は含まない。統合までの外部応答と端末の認証情報の取得は試験用。マップの取得・送信には固定応答を使っていない。
