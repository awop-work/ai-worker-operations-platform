# AWOP-05-10-R6-C1: WebのRunner ZIP配信を準備する

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 親：AWOP-05-10-R6
- 所有Repository：awop-web
- 依存：AWOP-09-11-R5（DONE、既存ボタン・Metadata契約を利用）
- Group Branch：coordination/awop-runner-download-20261001
- Integration target：develop（Control Plane／Web）、main（仕様）

## 目的

既存Runner Download Linkが相対Pathを使うため、Next.js public/runnerへ運用配置したVersion付きZIPを同一Originで配信する。ZIP自体はGitへ含めない。

## Write Scope

- `.gitignore`
- `README.md`
- `src/app/runner-settings/runner-settings.tsx`
- `src/app/runner-settings/runner-settings-logic.ts`
- `tests/runner-settings/`

## 受け入れ条件

- [x] public/runnerのVersion付きZIP／checksum運用コピーをGitの対象外にする
- [x] 既存Download Linkが /runner/awop-runner-0.1.0-darwin-arm64.zip で動くことを確認し、不要なUI変更を加えない
- [x] READMEにZIP原本のchecksum照合→配置→Control Plane Metadata設定→dev再起動を記載する
- [x] 公開Upload完了、Runnerの実行安全性やTask実行成功とは扱わない
- [x] Markdown・diff checkと必要な既存リンク検証だけを行い、文章／ignore変更で全体BuildやTest追加をしない

## Coordinator Handoff

配布Metadataの設定名はAWOP_RUNNER_RELEASE_METADATA_FILE。JSONは既存8項目（version、downloadUrl、sha256、architecture、operatingSystem、runtime、signature、notarization）を使用する。固定入力は親Ticketの通り。実ZIPの配置とHTTP検証はCoordinatorが行う。WorkerはZIPを作成・再署名・再送信・Commitしない。外部通信と依存追加は不要。Commit・Push・通常作業ツリー編集は禁止。

## Coordinator受入

Reportと2 Pathの実差分を確認。既存ボタン／相対ZIP Pathは変更不要。既存リンク検証6件と指定PathのParser確認、ignoreのZIP・checksum限定確認、Markdown・JSON・diff checkが成功。新Test・製品UI変更はなし。実Artifact配置とHTTP照合は親GateとしてCoordinatorが続ける。
