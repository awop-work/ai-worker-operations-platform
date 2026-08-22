# AWOP-10-12: Repositoryファイルサイズの定期チェック

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：`requirements/10-deployment-and-quality.md` 18.2、18.5の開発運用補助
- 対応AC：該当なし（Repository衛生）
- 依存：なし

## 目的

Repositoryの保守性と検証速度を保つため、Git管理対象のファイルが過度に肥大化したことを定期的に検出し、分割や除外の判断を早期に促す。

## 対象

- [x] 依存Packageを追加せず、Git管理対象の通常ファイルを走査するサイズ検査Commandを追加する
- [x] 128 KiB超を警告、512 KiB超を失敗として、対象Path・実サイズ・判定を機械的に表示する
- [x] `.git`、依存Package、Build・Coverage・Cacheなどの生成物を走査対象から除外し、除外理由を手順へ記録する
- [x] `npm run check:file-size`として単独実行でき、通常の`npm run check`からも実行されるようにする
- [x] しきい値と定期実行方法を開発手順へ記録する

## 対象外

- 既存の大きなファイルを、理由確認なしに削除・分割・圧縮すること
- ProductのArtifact容量制御、Database容量、Runtime監視、外部Storage監視
- Git履歴の書き換え、外部CIサービスや通知サービスの追加
- ファイル本文、Secret、Credential、Token、Raw Logの収集または出力

## 受け入れ条件

- [x] 同じ作業ツリーで繰り返し実行しても、対象集合・サイズ・終了Codeが再現する
- [x] 警告と失敗を区別でき、512 KiB超の通常ファイルがある場合は非0終了する
- [x] 既存Repositoryの通常実行が不要な失敗にならず、現在の最大ファイルが警告として把握できる
- [x] `npm run check`から検査が呼び出され、単独CommandもREADMEまたは開発手順から確認できる
- [x] しきい値境界、除外対象、ファイル欠落・読取失敗の否定系をTestで確認する

## 検証

- [x] サイズ境界（警告未満、警告超、失敗超）のUnit Test
- [x] 除外対象、非通常ファイル、読取失敗の否定Test
- [x] `npm run check:file-size`
- [x] `npm run check`
- [x] `git diff --check`

## 実装メモ

Gitの管理対象一覧を正本にし、実行環境に依存する未追跡生成物は判定へ混ぜない。警告は段階的な分割候補として記録し、既存の`package-lock.json`のような正当な大容量ファイルを自動変更しない。将来しきい値を変更する場合はTicketとTestを同じ変更で更新する。

## Coordinator Review

サイズ検査、Lint、Typecheck、決定表検査、対象Unit Testは成功した。AWOP-10-13でAgent Runtime隔離を修正後、実稼働Coordinator状態を保持した`APP_BASE_URL=http://127.0.0.1:3000 npm run check`が完走し、ファイルサイズ検査は既知の`package-lock.json`警告のみで終了Code 0だった。残る検証条件も満たしたため受入とする。
