# Rust 版の Project 削除と障害復旧

Control Plane PR #171 の再レビューで、削除成功後から次に Project 一覧を保存するまでの間に元の DB を失うと、削除前の一覧と正しいハッシュから Project が復活する経路を確認した。対象要件は REQ-02 §4.6。今回の変更は Rust 版に適用した。[レビュー指摘](https://github.com/awop-work/awop-control-plane/pull/171#issuecomment-7232313308)

削除 API は外部台帳に処理中の ID を条件付きで保存し、主 DB のコミット後に台帳の削除済み更新を確認してから成功を返す。復元 CLI は対象世代の Project 一覧を認証し、同じインスタンスの現行台帳にある削除 ID を DB 行と Artifact 本文から除く。台帳が読めない場合や処理中の ID が残る場合は復元を止める。元の主 DB が残っていれば、復旧用コマンドで削除記録と Project の不在を照合して処理を完了できる。[Control Plane の変更](https://github.com/awop-work/awop-control-plane/commit/3dc0c73554354d78095da29ef63d72f339b6bad8)

PostgreSQL 16 の隔離環境で、2 件の Project を含むバックアップ、削除前の一覧とハッシュを保存し、通常の API で 1 件を削除した。元の DB への接続を禁止し、一覧を再出力せずに隔離復元したところ、残る 1 件の DB 行と本文だけが復元された。台帳に接続できない場合とハッシュ不一致の場合は復元先 Volume が作成されず、削除 API の権限・同時実行・障害時補償の既存試験も通過した。

ローカル試験では、条件付き更新に応答する独立したサービスで保存先を模擬した。承認済み S3 への署名付き転送と保存応答、同じ障害条件での実 Staging 復旧は G1-B の受入時に確認する。[復旧手順](../../../../operations/backup/control-plane-recovery.md)・[G1-B 受入条件](../../../../research/migrations/rust/compatibility-matrix.md)
