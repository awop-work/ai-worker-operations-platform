# staging-retained-release-rehearsal-review 実行Summary

- Task: staging-retained-release-rehearsal-review
- Worker: slot-1
- Attempt: 719d81a5-b2d3-4b57-8301-ad3c20ccd503
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-11-29T17:48:56.262Z

## 実行結果

レビューは完了。記録上、旧 TypeScript 版と Rust 版の展開先は VPS に残る一方、元の配布アーカイブ一式は確保されておらず、指定された origin/main の通常 Workflow から両方の保持済みリリースをライブで切り戻して復帰する経路は確認できない。G1 の実 Staging 切戻し・復帰は未完了であり、隔離 DB での実行をその代替証拠にはできない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git rev-parse origin/main; git diff --stat origin/main -- <指定範囲>: HEAD は 504228dee60c6ebb01c4c4440cd202b349c8e785、ローカル origin/main は指定の c5043cd6731b4af17fae0d1a3f622297753b639f。対象範囲に差分があり、compatibility-matrix.md は未コミット変更、指定 Summary は未追跡。ネットワークへ接続せず、origin/main のローカル参照を比較した。
- git show origin/main:<指定された workflow、deployment script、compatibility matrix>; 指定 Summary の読取: 配布入口、artifact 検証、切戻し条件、受入条件を静的に確認した。テスト、VPS 接続、配布、障害注入は実行していない。

## Findings

- 報告（未検証）: 【阻害事項・実装】origin/main の [.github/workflows/deploy-staging.yml](../../[local path omitted] は通常の control-plane を Rust としてビルドし、旧 Node 版を作る g1-a は初回先行配布用に固定している。[remote-deploy.sh](../../[local path omitted] は Rust 稼働中の g1-a を拒否する。したがって g1-a の再実行や source SHA の指定は、保持済み旧版への通常切戻し入口にはならない。
- 報告（未検証）: 【阻害事項・来歴】[deploy.sh](../../[local path omitted] はアーカイブ、unit、manifest、SHA256SUMS、awop-node を要求し、archive と unit の digest に基づく release ID を検査する。[remote-deploy.sh](../../[local path omitted] は同じ source・run・attempt の成功済み preflight を要求し、既存展開先の再利用時もアーカイブとの内容照合を行う。指定 [Summary](../../[local path omitted] は両 Actions 実行の取得可能 artifact が 0 件で、検証済みアーカイブ一式を確保できなかったと記録している。展開先や commit だけから元アーカイブの同一性を推定したり、manifest・成功記録を作り直したりすることはできない。
- 報告（未検証）: 【観測事実・ライブ経路】[README](../../[local path omitted] が記す Rust 稼働後の旧版への application-only 切戻しは、受付停止対応の保存済み旧版を選び、現行 Rust の awop-db で旧版の移行履歴と残件を検査する。[remote-deploy.sh](../../[local path omitted] は未適用 migration や不一致を拒否し、held 応答と drain 完了を確認し、旧版への復帰時には Prisma migration を適用しない。ただし、この低水準処理が存在することと、必要な来歴を持つ入力を通常 Workflow が供給できることは別であり、後者は本件で確認できない。
- 報告（未検証）: 【観測事実・自動復旧】起動または health 失敗時の自動 rollback は、意図的な旧版切戻しと別の経路である。[remote-deploy.sh](../../[local path omitted] は drain、直前の成功記録、release ID、schema 互換性を検証し、不明なら切戻しを見送る。[README](../../[local path omitted] は過去 release の手動切替や source commit の往復を、この失敗時 rollback の検証証拠としない。障害注入は本レビューの対象外。
- 報告（未検証）: 【提案・隔離検証】将来、保持済み実行ファイルの識別と完全性を既存の信頼できる記録に照合できる場合、VPS 上の別 PostgreSQL、別ポート、合成データ・専用設定を使って旧版→Rust→旧版などを個別起動し、migration 履歴、held 応答、drain、認証・API の実挙動を比較することは、そのホストと隔離 DB 上の実行互換性の証拠になる。実際の live systemd、配布 preflight、release provenance、公開経路、実 DB の状態、ライブ切戻し・復帰の証拠にはならない。実施可能性とバイナリの来歴は未確認であり、今回実行していない。
- 報告（未検証）: 【観測事実・受入】[compatibility-matrix.md の origin/main 版](../../[local path omitted] は実 Staging で互換対応済み旧版への切戻しを要求する。指定 Summary は旧版への切戻しと Rust 版への復帰を未実施、Runner の実 Task・Lease・結果返送・取消し等も未検証と記録している。G2 のローカル個別試験の記録はあるが、中央 make verify は Protocol Clippy で停止したとされる。origin/main の matrix は実 S3 を G1-B 未完了条件としている一方、作業ツリーの記録は今回の検証から利用者指定で対象外と述べており、対象外扱いを要件達成の証拠にはできない。
- 報告（未検証）: 【比較上の注意】上記の workflow・script の行番号は origin/main c5043cd6 の内容を指す。クリック先の現在の作業ツリーは別コミットであり、workflow の Rust 選択、g1-a、deploy hold などに差があるため、表示される行と内容が一致しない場合がある。指定 Summary は origin/main に存在せず、作業ツリーの未追跡ファイルとして証拠に用いた。

## Follow-up

- 保持済み両リリースの元アーカイブ、unit、manifest、成功記録と、それらを現在の配布手順の同一 attempt preflight に結び付ける正当な経路の有無を、許可された範囲で別途確認する。見つからなければ G1 のライブ切戻し・復帰は未達のままとする。
- 隔離検証を行う場合は、対象バイナリの識別根拠、専用 DB と設定、検証ケース、実環境と共有しない資源を事前に確定する。ライブ切替や外部接続の判断・実行は本レビューに含まれない。
