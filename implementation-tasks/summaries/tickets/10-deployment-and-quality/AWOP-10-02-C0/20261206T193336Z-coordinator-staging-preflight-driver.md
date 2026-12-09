# AWOP-10-02-C0 実行Summary

- Worker: Coordinator
- Attempt: MacからのStaging配布で使う事前検査手順の確認
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-06T19:33:36Z

## 実行結果

既存のMacからSSHで配布する手順を、Rustの配布前検査に合わせた。先にキャッシュ済みのLinux amd64環境で `awop-db` だけをビルドして事前検査へ渡し、事前検査が成功してからアプリ本体をビルドする。事前検査の記録はControl Planeと中央配布スクリプトの両方のCommitに結び付ける。未コミットの変更があるチェックアウトは配布入力に使用しない。

## 変更Path

- プロジェクト共通基盤内の既存ローカル配布手順。製品Repositoryの変更なし。

## 検証

- 外部コマンドを模擬した実行で、先行ビルドがネットワークなしの `awop-db` のみであること、事前検査へバイナリを渡すこと、本体のビルドが事前検査記録の照合後であることを確認した。
- 違う中央配布Commitの事前検査記録と、未コミット差分のある作業先が転送前に拒否されることを確認した。

## Findings

- [Linux配布前検査の結合試験](20261206T191703Z-coordinator-linux-preflight-postgres.md)の候補を、実Stagingへ送る前の手順を確認した。今回の試験ではSSH接続や配布を行っていない。

## Follow-up

- G1対応分を含むControl Planeと中央Repositoryの確定版で、実Stagingの事前検査を通してから配布を実行する。
