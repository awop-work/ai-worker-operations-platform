# AWOP-05-01-P5: ADRとRunner安全境界の判定

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 親チケット：AWOP-05-01
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.1〜8.7、[13 Decisions](../../../requirements/13-decisions.md) B-06、B-08
- 対応AC：AC-21、20.1共通安全確認
- 依存：AWOP-05-01-P1、AWOP-05-01-P2、AWOP-05-01-P3、AWOP-05-01-P4

## 目的

4つの安全境界試験の結果を統合し、採用方式または不成立の結論、影響要件、Release blocker、後続実装の再見積もり条件をADRへ固定する。

## 対象

- [x] process、File、egress、ResourceのEvidenceを結果・未検証範囲・再現条件付きで整理する
- [x] 採用方式、非採用方式、安全停止条件、Runner disabled条件を決定する
- [x] AWOP-05-02、AWOP-05-07、AWOP-05-08、AWOP-05-10への引継ぎと再見積もり条件を記録する
- [x] B-06、B-08の承認前に確定できない事項を未決定として明示する

## 対象外

- Runner本番実装、配布、署名、notarization
- B-06、B-08の承認そのもの
- 実測値がない容量・時間条件の推測確定

## 受け入れ条件

- [x] 4領域の全受け入れ条件と未検証範囲がADRから追跡できる
- [x] 成立しない安全境界が警告だけで残らず、安全停止またはRelease blockerになる
- [x] 後続Runner実装が採用方式を一つに絞れる根拠と、再見積もり条件がある
- [x] ADRにSecret、Credential、Token、利用者データ、ローカル絶対Pathを記録しない

## 検証

- [x] 前4子チケットのEvidenceと要件・ACのCoverage確認
- [x] ADR Review：採用・非採用・Release blocker・後続引継ぎ
- [x] 未決定値、矛盾、未検証境界の検査

## 実装メモ

AWOP-13-04のSpike結果を正本の入力として、成功結果だけをつなぎ合わせない。OS強制sandbox、許可先egress、Memory、daemon化など未確認の境界はProduction Runnerの有効化条件として残す。

## Coordinator Review

`w2-awop-05-01-p5-safety-boundary-adr` の実差分、Summary、P1〜P4 Evidence、要件、後続Ticketを確認した。`docs/adr/0003-local-runner-safety-boundary.md` は、P2のOS Credential store、P3の許可先実接続、P4のMemory enforcement、対応版行列を未確認のまま成功扱いにせず、Runner `DISABLED`／`RELEASE_BLOCKER`として固定している。B-06／B-08も`OPEN`のまま維持し、AWOP-05-02／05-07／05-08／05-10への引継ぎと再見積もり条件を記録している。Evidence Path存在確認、`npm run check:decisions`、`git diff --check`が成功し、P5の受け入れ条件を満たすため`DONE`とする。P2とP4の正式Blockerは解消していないため、親AWOP-05-01は`IN_PROGRESS`のまま維持する。

P4追補attempt 1の実差分、Summary、現行macOSでの`taskpolicy -m`基準／超過Probeを確認した。現行ホストではMemoryを`APPLIED`として観測できるが、Node.js 22.12.0で取得した証跡でありRepository engineのNode.js `>=24.14.0 <25`外であるため、対応版・権限行列・Production CapacityのEvidenceには昇格させない。P4正式Ticketは`BLOCKED`、P2のOS Credential境界も`BLOCKED`、Production Runnerは`DISABLED`／`RELEASE_BLOCKER`のまま維持する。

P4対応runtime再検証attempt 1のReport、Summary、変更なしの実差分、Node.js 24.18.0／npm 11.16.0でのBuild・Typecheck・9件のTest・Memory Spike結果を確認した。現行macOS・現User権限ではP4のResource受け入れ条件が成立したため、正式P4を`DONE`へ更新する。ただしP2のOS Credential、P3の許可先実接続、別OS／権限行列、Production Capacity、B-06／B-08は未解除であり、Production Runnerは`DISABLED`／`RELEASE_BLOCKER`のまま維持する。
