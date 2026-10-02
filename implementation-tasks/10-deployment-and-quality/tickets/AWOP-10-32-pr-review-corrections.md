# AWOP-10-32: 配布・Session変更のPRレビュー修正と統合検証

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：requirements/05-local-runner.md（導入・手動更新）、requirements/06-task-assignment.md、利用者のPRレビュー修正依頼
- Repository：spec／awop-control-plane／awop-runner／awop-web
- Group Branch：delivery/non-agent-changes-20261002（先行修正）、coordination/awop-runner-download-20261001（後続統合）
- Integration target：spec／Runnerはmain、Web／Control Planeはdevelop
- 依存：AWOP-05-10-R6、AWOP-05-10-R7-C0／C3／C9の受入済みScope

## 目的・対象外

完了済みScopeを再定義せず、Web #31／#32、Control Plane #127／#128、Runner #44／#45のレビュー指摘を修正し、後続PR Headで先行PRとの組合せを検証する。新機能、Protocol変更、署名・公証の再実行、実HOME導入、公開・Deploy、main／developへのMergeは対象外。

## Write Scope

- Control Plane: Browser composition test、Settings serializers、対応serialization test、PR統合時の競合箇所
- Runner: 配布Integration fixture、installation lifecycle、App install呼出し、既存Error constructor、対応Unit／Integration fixture、Integration実行script、PR統合時の競合箇所
- Web: #31／#32の統合競合箇所（登録コード・DMGとTask UI／Sessionを保持）
- spec: 本Ticket、一覧、進捗件数

## 判定と根拠

| PR／指摘 | 判定 | 根拠・対応 |
| --- | --- | --- |
| [Control Plane #127](https://github.com/awop-work/awop-control-plane/pull/127#pullrequestreview-5388897078) P1 | 必須修正 | Session activityは意図した公開composition surface。既存期待一覧へrecordUserOperationを追加し、関数の存在を確認。製品認証境界は変更しない。 |
| [Runner #44](https://github.com/awop-work/awop-runner/pull/44#pullrequestreview-5388897338) P1 | 必須修正 | R6の必須iconをsynthetic配布fixtureにも同梱。IntegrationのENOENTを修正。 |
| Runner #44 P2 | 必須修正 | 新規raw TypeScript classを既存tagged error方式へ置換。安全な例外識別と起動案内を保持。 |
| [Runner #45](https://github.com/awop-work/awop-runner/pull/45#pullrequestreview-5388897614) P1 | 必須修正 | requirements/05の手動更新PAUSED再起動とC9のCLI維持に照合。共有installは従来どおりservice開始、Appの初回installだけAFTER_REGISTRATIONを指定。CLI開始・App待機・更新rollbackを分けて検証。C10の登録fixtureはこのApp phaseを明示する。 |
| Runner #45 P2 | 必須修正 | 起動／DMG検証のraw classをtagged errorへ置換。DMG検証phase、cause、detach失敗時のmount保持を維持。 |
| [Control Plane #128](https://github.com/awop-work/awop-control-plane/pull/128#pullrequestreview-5388897851) P1 | 必須修正 | R7 C3／C4のVersion付き同一Origin DMG契約。producerと2つのserializerで同じparserを使い、ZIP・別Version・query URLを拒否。validated Metadataから両Settings応答への回帰を追加。 |
| [Web #31](https://github.com/awop-work/awop-web/pull/31#pullrequestreview-5388896794)／[Web #32](https://github.com/awop-work/awop-web/pull/32#pullrequestreview-5388898028) | 単体修正不要・統合必須 | 各単体仕様は適合。#32 Headへ#31を取り込み、登録コード・DMGを保持した最終CIで確認。 |
| VM Worker resource gate DISABLED／DMG detach失敗 | 統合検証の必須修正 | 単独実行は成功したが、最終HeadのCIとローカル並列実行で再現。安全な判定情報はcpu-limitのrequired-probe-unverified。Integrationファイルを直列実行してCPU probe／DMG検証の同時負荷を分離する。製品制限、probe観測条件、fail-closed、test数、skip条件は変更しない。 |

## 受け入れ条件

- [x] 指摘と要件・Ticketを照合し、修正前の配布fixture・Session composition・DMG serialization・CLI install開始の失敗を確認
- [x] 対象修正の型検査と正常／拒否／rollback／App登録前待機の局所検証に成功
- [x] #127を#128へ、#44を#45へ、#31を#32へ取り込み、DMG・App登録と先行Task／Session変更を保持
- [x] 各最終HeadのRequired CIに成功。Control PlaneはCritical DB Gate、RunnerはIntegration・Build・unsigned distribution validationまで確認
- [x] 最終Head、CI、未実施のRelease Gateを記録し引渡し

## 局所検証・構成確認

修正前: #127 compositionの期待key不足、#44 icon欠損、#128のDMG拒否／ZIP受理、#45のCLI install未開始を再現。
修正後: composition 4件、DMG応答3件、Runner #44の配布・VM・CLI 8件、Runner #45の導入／App／DMG 31件が成功（fail／skip 0）。#128の統合後API型検査も成功。

main.tsとrelease.tsは既存のError定義を小さな関数へ置換し、責務を増やさないため分割なし。Settingsでは重複Distribution parserと専用validatorを削除し、producerの正本へ接続。InstallationにはApp専用phaseだけを追加し、CLI起動とupdate経路を保持。新規外部依存なし。

Control Plane #127／#128の最終Headは通常checkとCritical DB Gateが成功。Runner #44、Web #31／#32もRequired CI成功。#128の最終統合コードで担当変更DB・認可・競合34件（fail／skip 0）を確認。Web統合Headは標準check42件、Runner設定20件が成功。Runner #45はDMG単独3件成功後、並列IntegrationでDMG解除と2つのVM gateの失敗を再現し、直列化後の全Integration 133件（fail／skip 0）が成功。最終PR CIのIntegration・Build・unsigned distribution validationも成功。正式な再署名・公証・配布、Staging配置、main／developへのMergeは未実施。


## 最終HeadとCI

| PR | Head | CI |
| --- | --- | --- |
| Web #31 | cd8b1f7bc3853be4e698474251e5259932e659ba | [成功](https://github.com/awop-work/awop-web/actions/runs/36969249590) |
| Web #32 | b2290228970f117b3e125c936329b2e661b77b70 | [成功](https://github.com/awop-work/awop-web/actions/runs/36978545664) |
| Control Plane #127 | 01652a3fbb621d638a6b2568afa4b0f10b972e3c | [通常check・Critical DB成功](https://github.com/awop-work/awop-control-plane/actions/runs/36975855994) |
| Control Plane #128 | 746166931de7e73ff8778c4cb9d31f4ee0aac82a | [通常check・Critical DB成功](https://github.com/awop-work/awop-control-plane/actions/runs/36978298059) |
| Runner #44 | 6ca06b1df42a5ca5a59048f98317a00c7c84dce1 | [成功](https://github.com/awop-work/awop-runner/actions/runs/36975853872) |
| Runner #45 | 8c5b6ebb9c26fa7a40173d00ca6bbc5e99d0d0e5 | [Integration・Build・unsigned配布検証成功](https://github.com/awop-work/awop-runner/actions/runs/36981005753) |
