# AWOP-10-35 のローカル成果の受け入れ

- Worker: coordinator
- Outcome: ローカル受け入れ完了
- Execution Repository: spec、control-plane、web、runner
- Updated At: 2026-11-18T08:26:13Z

利用者の指定に従い、Coordinator が各 Ticket の受け入れ条件、現行差分、実行結果、独立レビューを照合して判定した。Control Plane は再送修正後の検証コピーと1,335入力、Web はテスト・ブラウザ検証時のコピーと289入力が一致した。共通CLIの下書きには現在の実行報告がないため、受け入れ結果は正式 Ticket に記録した。

| Ticket | 判断の根拠 |
| --- | --- |
| C0 | 現行の専用 Demo コンパイルで旧方式と同一出力。コンパイルと import 書換えは旧20.928・23.942秒、現行7.855・8.751秒。CI と同じ DB リセット CLI から現行22ファイル・108件が成功し、空・失敗・スキップ等を共通 TAP 判定が拒否することも確認した。旧19ファイルの記録と、その後のテスト登録変更を区別した。容量不足時の Docker 起動レビュー指摘は修正済み。[計測と負例](20261118T051500Z-coordinator-acceptance-ci-and-continuity.md)、[現行の実 DB](20261118T071415Z-coordinator-c6-live-and-result-replay.md) |
| C3 | CI 差分は既存 compiler の直接起動への1行変更。既存の2診断プログラムを維持し、旧新3組で出力が一致した。局所 wall time の安定した短縮は確認できなかった。現行の root 140件、nested 701件（53ファイル）、Lint、型検査、Next.js ビルドが成功した。[独立レビュー](../AWOP-10-35-C3-CURRENT-REVIEW/20261117T030128Z-slot-1-attempt-01.md)、[収集](20261117T051300Z-coordinator-web-after-c9-tests.md)、[ビルド](20261117T051432Z-coordinator-web-after-c9-build.md) |
| C8 | Plan 更新2入口の照合を集約し、読み取り側の順序と拒否時の無作用を保持。現行3ファイルのハッシュが独立照合と一致し、対象124件、コンパイル、Lint が成功した。[対象検証](20261117T171450Z-coordinator-c8-current-unit.md)、[独立照合](../AWOP-10-35-C8-EVIDENCE-REVIEW-20261117/20261118T015733Z-slot-1-attempt-03.md) |
| C9 | 公開入力型を保ち、既定 adapter で選択別の送信内容、古い応答の拒否、差し戻し時の入力を確認。対象90件と、模擬 API を使う実ブラウザ検証が成功した。[対象検証](20261118T021738Z-coordinator-c9-focused-current.md)、[ブラウザ](20261117T053111Z-coordinator-web-after-c9-browser.md)、[独立レビュー](../AWOP-10-35-C9-INPUT-IDENTITY-REVIEW-20261118/20261118T032625Z-slot-1-attempt-01.md) |
| C10 | Settings の status Map を除去し、既存 Browser client の HTTP 状態と実行時 fetch を使用。対象34件に加え、既存の logic・render を含む全 nested 収集が成功した。[対象検証](20261118T020818Z-coordinator-c10-focused-current.md)、[検証対応](20261117T152600Z-coordinator-c10-validation-mapping.md)、[独立レビュー](../AWOP-10-35-C10-CURRENT-REVIEW-20261117/20261117T043308Z-slot-3-attempt-01.md) |
| C11・C17 | C11 は rollback fixture の Project に限定した後片付け。C17 は既存 Cancel C2 の compiler・Critical・定期グループへの登録。現行型検査、全 Critical、影響する Cancel 3ファイル11件の実 DB 実行を照合した。[Cancel 検証](20261118T014246Z-coordinator-cancel-and-actor-current.md)、[C11 レビュー](../AWOP-10-35-C11-REVIEW/20261116T191659Z-slot-1-attempt-01.md)、[C17 レビュー](../AWOP-10-35-C13-C17-CURRENT-REVIEW-20261117/20261117T055203Z-slot-2-attempt-02.md) |
| C12 | committed receipt を後時刻に再送し、同じ応答と Claim・Lease・Reservation・Execution・outbox 各1件、Task と Queue の不変を確認。旧ファイルを退役し、権限取消と制約 rollback の実 DB ケース、永続化エラーの単体ケースを既存の所有先で確認した。[入力照合](20261118T025039Z-coordinator-c12-c14-input-identities.md)、[独立レビュー](../AWOP-10-35-C12-C14-SCOPE-REVIEW-20261118/20261118T025733Z-slot-1-attempt-03.md)、[現行の実 DB](20261118T071415Z-coordinator-c6-live-and-result-replay.md) |
| C13 | Human Gate 同時判断の勝者・履歴・Decision・Audit と、RETURN 後の直接承認拒否・状態不変を維持。現行の compiler、Critical、定期グループ登録と実 DB 結果を照合した。[ブラウザ API の実 DB](20261117T051110Z-coordinator-db-followup.md)、[独立レビュー](../AWOP-10-35-C13-C17-CURRENT-REVIEW-20261117/20261117T055203Z-slot-2-attempt-02.md)、[現行の実 DB](20261118T071415Z-coordinator-c6-live-and-result-replay.md) |
| C14 | 現行の production fence に対して同世代のみ受理し、前後世代を拒否。rollback 後の状態不変と、失敗後の非ゼロ世代の復元を実 DB で確認した。旧 wrapper のテストを退役した。[入力照合](20261118T025039Z-coordinator-c12-c14-input-identities.md)、[独立レビュー](../AWOP-10-35-C12-C14-SCOPE-REVIEW-20261118/20261118T025733Z-slot-1-attempt-03.md)、[現行の実 DB](20261118T071415Z-coordinator-c6-live-and-result-replay.md) |
| C15 | WAITING の3投影、欠落・不正な停止証明での無書き込み、正常な場合の worker による Lease 解放、Claim／Reservation と更新済み Lease の保護を確認。共有 DB gate の登録、対象18件と現行 Critical の成功を確認した。[対象実 DB](20261118T014610Z-coordinator-waiting-r4-current.md)、[独立レビュー](../AWOP-10-35-C15-REVIEW/20261116T192246Z-slot-1-attempt-02.md)、[現行の実 DB](20261118T071415Z-coordinator-c6-live-and-result-replay.md) |
| C16 | 現行 Runner と検証コピーの比較対象398ファイルが一致。既存の通常 CI の Unit コマンドで Finalizer・Transport を収集し、1,496件中1,495件成功、失敗0件。スキップは既存の署名済み配布物用1件。増分には後続の既存テストも含む。Release の型検査と配布工程は別で、未署名 DMG は現行入力で検証済み。[独立レビュー](../AWOP-10-35-C16-CURRENT-REVIEW/20261117T030118Z-slot-2-attempt-01.md)、[未署名 DMG](20261118T014022Z-coordinator-runner-unsigned-current.md) |
| C20 | 同じ Project の Role・Membership・Assignee を fixture に用意し、後片付けも同じ Project に限定。既存4ケースと認可を維持し、Browser operations 16件と対応する単体3件が成功した。[差分](20261118T025343Z-coordinator-c20-scope-inspection.md)、[実 DB](20261118T014246Z-coordinator-cancel-and-actor-current.md)、[独立レビュー](../AWOP-10-35-C20-REVIEW/20261117T024609Z-slot-1-attempt-01.md) |

Runner の Unit 初回は、隔離設定がプロセス観測と一時 IPC を妨げ、検証コピーにローカル Git 履歴がなかった。既存テストが必要とするローカル環境を整えた再実行の結果を採用した。

判定した13件を受け入れた。既に受け入れ済みの8件と合わせて、C0〜C20の全21件を `DONE` にした。

## 親 Ticket のローカル統合

- Control Plane の `npm run check` が指定する準備・型検査、境界検査、ファイルサイズ、独自クラス検査、Lint、通常テスト、Next.js 本番ビルドを完了した。最初の検証コピーに不足した設定・文書を揃え、該当工程から再開した。通常テストは2,937件成功、失敗0件、別ゲート用などの既存スキップ333件。
- 現行の Critical DB 108件、署名済み Runner と実 macOS VM を使う C6、Map の実 Git・実 DB 1件がすべて成功し、失敗・スキップは0件だった。Map は使い捨て Git リポジトリと専用 PostgreSQL 16を使う既存のテストをそのまま実行した。Control Plane の対象入力は SHA-256 `7c4ed8ffbb70beff2bab30fd7266ba74ae8c55948d15f7352ed7c69c74e2fb07`。[Critical DB と C6](20261118T071415Z-coordinator-c6-live-and-result-replay.md)
- Protocolは262テストと74ファイルの配布内容を確認した既存結果を参照し、現行の公開ソースが Consumer の検証用パッケージと一致することを照合した。[Protocolの検証](20261116T060200Z-coordinator-protocol-current-validation.md)

親 Ticket は最終統合と Hosted CI 上の時間・負荷の比較を追跡するため `IN_PROGRESS`。
