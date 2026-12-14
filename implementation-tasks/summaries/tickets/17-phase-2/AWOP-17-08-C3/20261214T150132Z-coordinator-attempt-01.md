# AWOP-17-08-C3 実行Summary

- Worker: coordinator
- Attempt: 手動記録／別コンテナでの通常起動と通信
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-14T15:01:32Z

## 実行結果

awop-runner PR #81 の `0b65876386` で、Runnerの通常起動からAIとテストの許可先までを、このMacのLinux GNU ARM64環境で確認した。[第2試行](./20261214T144413Z-slot-1-attempt-02.md)の起動失敗は[第3試行](./20261214T145402Z-slot-1-attempt-03.md)で解消した。登録保護と工程別の制限を受け入れた。親チケットの受け入れと配布は保留している。

## 変更Path

- `detailed-design/infrastructure/README.md`、`detailed-design/sequence/README.md`
- `implementation-tasks/17-phase-2/tickets/AWOP-17-08-C3.md`、`implementation-tasks/EXECUTION_ORDER.md`
- `implementation-tasks/17-phase-2/tickets/AWOP-17-07-C4.md` に実機の前提確認を追記

## 検証

- awop-runner の `containers/stages/` で、合成登録と隔離したHTTPS模擬先を使った。Linuxでの `cargo test --offline --locked` による試験バイナリのビルドと、MacでのRust試験（security 11件、CLI 3件）は成功。
- `docker compose up` から `service` と `start` を確認。3つのUID、マウントと通信の名前空間はそれぞれ別。Docker管理ソケットは渡さず、AIとテストから登録情報や相手の経路にアクセスできなかった。実装時のAIだけが承認領域に書き込めた。探索・評価・テストは読み取り専用だった。
- `docker compose restart` で登録を保持し、再作成直後は未登録で両経路が閉じた。登録世代の不一致、工程違い、書き込み可能な作業元、有効な別の通信機器を拒否した。
- 通常の `awop stage-get` と試験用経路で許可先に接続した。模擬先の最終受信はAI用5件、テスト用4件、許可外0件。AI用の1件は転送元で、転送先には届かなかった。相互接続、用途・対象・ポート違い、許可指定のないテストで受信増加なし。初回の集計はログの反映前だったため、反映を待って再集計した。
- 試験専用のコンテナ、ネットワーク、ボリュームと子・Runnerの試験イメージを削除した。

## Findings

- 停止中の仮想機器の存在だけで拒否すると標準の隔離構成でも起動できなかった。修正後は機器の稼働状態とIPv4・IPv6経路を照合する。
- 通信は所有者が指定した固定HTTPS GETに限る。外部CLIの認証状態は所有者の申告が前提。実際の認証、ペアリング、Task受領、Mac版の隔離ホスト有効化は行っていない。

## Follow-up

- AWOP-17-08-C4で登録・許可操作、AWOP-17-08-C9で未導入Macの起動、AWOP-17-08-C7で2人の実行から結果返送までを確認する。
- AWOP-17-07-C4は承認済みの署名・公証済みDMG、独立した照合情報、隔離した対応Macが揃うまで保留する。今回のMacは対象OSと異なり、確認したDMGも修正前だった。
