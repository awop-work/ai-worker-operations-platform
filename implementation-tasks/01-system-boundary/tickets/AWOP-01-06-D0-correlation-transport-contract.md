# AWOP-01-06-D0: Correlation Transport契約とHeartbeat所有者

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 親チケット：AWOP-01-06
- 対応要件：`requirements/01-overview.md` 3.2〜3.3、`requirements/05-local-runner.md` 8.4・8.6、`requirements/09-interface-and-artifacts.md` 16.1〜16.4
- 依存：AWOP-01-06共有Structured Log、AWOP-03-01、AWOP-03-02、AWOP-09-01、AWOP-04-02、AWOP-05-05、AWOP-05-06

## 目的

Web、Controller、Runnerの実経路を実装する前に、Correlation Contextの境界契約とHeartbeatからOFFLINE／WAITINGへ反映する責任所有者を決定する。未確定のHeader、Envelope、再接続方式、認証方式を実装Taskが推測しない状態にする。

## 対象

- [x] Request／Task／Execution／OperationのCorrelation Contextと必須項目・任意項目を決定する
- [x] Web Request、Controller処理、Runner HTTPS／WSS Message、Result／Event／HeartbeatのどこへContextを配置するか決定する
- [x] Context欠落、形式不正、上流Contextとの不一致、別Operation ID差し替え、再接続時の関連付けを決定する
- [x] Heartbeat受信、30秒OFFLINE判定、Execution WAITING反映の業務所有者と後続Ticketを決定する
- [x] D0後のPropagation実装、境界否定Test、Web→Controller→Runner統合Testを非重複Taskへ分ける

## 対象外

- Web/API Endpoint、Controller、Runner HTTPS／WSS、Heartbeat、Resultの製品実装
- 認証、Project権限、DB Migration、Runner Credential、Structured Log Sinkの実装
- B-06、B-08の未承認値の確定

## 受け入れ条件

- [x] Correlation Contextの項目、生成主体、検証主体、信頼境界、許容期間が文書から追跡できる
- [x] HTTP／WSS／Envelopeの配置、欠落・不正・改変・再接続時の扱いが決定または未決定として明記される
- [x] HeartbeatからOFFLINE／WAITINGへの状態反映の所有者と依存Ticketが一つに定まる
- [x] D0後の実装・否定Test・統合Testの非重複Write Scopeと依存順が記録される
- [x] 未承認の仕様値、Secret、Credential、Token、利用者データ、ローカル絶対Pathを確定・記録しない

## 検証

- [x] AWOP-01-06、Requirements、関連Ticket、Schema、既存SourceのCoverage確認
- [x] Decision／未決定事項の整合性確認
- [x] `git diff --check`と参照Pathの存在確認

## 実装メモ

現Repositoryには実Operation API、Controller処理、Runner HTTPS／WSS transportがまだない。D0は実装を先取りせず、正本に基づく契約と後続分割だけを固定する。

## Coordinator Review

`w2-awop-01-06-d0-correlation-transport-contract` attempt 1のReport、Summary、`docs/adr/0004-correlation-transport-contract.md`の実ファイルを確認した。Correlation Context各項目の生成・検証・失効境界、HTTP／WSS／Envelope／Result／Event／Heartbeatの配置、欠落・形式不正・改変・旧Session・再接続時の副作用停止、HeartbeatからOFFLINE／WAITINGへの単一所有者、後続Taskの非重複Write Scopeと依存順が受入条件を満たしている。未承認のHeader、Frame、認証方式、Retry／Backoff、TTL、B-08時間値は未決定のまま保持されている。参照Path、`npm run check:decisions`（24 decisions、142 Ticket IDs、8 B IDs）、`git diff --check`相当の検証も確認した。不在だった過去Summaryは既存の受入済みSummaryと正本で代替可能であり、D0固有の未確認事項ではないため、D0を`DONE`とする。親AWOP-01-06の実経路Propagation条件は別Taskとして未完了のまま維持する。
