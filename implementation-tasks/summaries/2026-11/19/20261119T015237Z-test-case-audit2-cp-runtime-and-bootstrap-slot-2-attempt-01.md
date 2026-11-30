# test-case-audit2-cp-runtime-and-bootstrap 実行Summary

- Task: test-case-audit2-cp-runtime-and-bootstrap
- Worker: slot-2
- Attempt: 6ff008cb-abf4-438b-940c-dad2d7bc9ec4
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T01:52:37.273Z

## 実行結果

指定コミットの HEAD 一致を確認し、58 宣言を識別した。対象テスト、製品の構成入口、招待要件、CI の DB ゲートを部分的に確認したが、各ケースの製品経路と近い代替テストの照合が完了していないため、削除可否は未判定とする。テストや DB は実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD && git rev-parse --verify e093d39b45979b5e05303a6bb7f6600b8e4b0c6f && git status --short: HEAD は指定コミットと一致。作業ツリーの変更表示なし。
- CASE|tests/unit/auth-server-runtime-owner.test.ts|198|未判定|起動時に Request と Audit の境界を転送できなければ Browser 認可経路が変わり得る。実リクエスト経路と代替の照合が不足|tests/unit/auth-server-runtime-owner.test.ts:198; src/auth/server-production-runtime.ts:1026: 未判定
- CASE|tests/unit/auth-server-runtime-owner.test.ts|236|未判定|異なる Browser 境界を注入した起動で拒否できない場合の影響と、bootstrap 側の代替範囲の照合が不足|tests/unit/auth-server-runtime-owner.test.ts:236; tests/unit/auth-server-bootstrap.test.ts:469: 未判定
- CASE|tests/unit/auth-server-runtime-owner.test.ts|257|未判定|起動の重複や停止後の依存公開が接続管理に及ぼす影響と代替を未照合|tests/unit/auth-server-runtime-owner.test.ts:257; src/auth/server-runtime-owner.ts:363: 未判定
- CASE|tests/unit/auth-server-runtime-owner.test.ts|313|未判定|Safety worker 実行中の停止で DB 接続を先に閉じる故障と代替テストを未照合|tests/unit/auth-server-runtime-owner.test.ts:313; src/auth/server-runtime-owner.ts:363: 未判定
- CASE|tests/unit/auth-server-runtime-owner.test.ts|351|未判定|ローカル HTTP と Runner transport 無効時の起動・拒否経路および代替を未照合|tests/unit/auth-server-runtime-owner.test.ts:351; src/auth/server-runtime-owner.ts:363: 未判定
- CASE|tests/unit/auth-server-runtime-owner.test.ts|433|未判定|注入した OAuth identity callback が実リクエストに届かない場合の影響と代替を未照合|tests/unit/auth-server-runtime-owner.test.ts:433; tests/integration/github-oauth.test.ts:353: 未判定
- CASE|tests/unit/auth-server-runtime-owner.test.ts|493|未判定|既定 OAuth identity upsert が owner の Prisma に届かないとログイン時の identity 保存が壊れ得る。実経路と代替を未照合|tests/unit/auth-server-runtime-owner.test.ts:493; src/auth/server-production-runtime.ts:1026: 未判定
- CASE|tests/unit/auth-server-runtime-owner.test.ts|537|未判定|起動前停止後の再起動と接続生成の扱いについて、呼出元と代替を未照合|tests/unit/auth-server-runtime-owner.test.ts:537; src/auth/server-runtime-owner.ts:363: 未判定
- CASE|tests/unit/auth-server-runtime-owner.test.ts|556|未判定|並行起動中に依存が早期公開または二重生成される故障の到達経路と代替を未照合|tests/unit/auth-server-runtime-owner.test.ts:556; src/auth/server-runtime-owner.ts:363: 未判定
- CASE|tests/unit/auth-server-runtime-owner.test.ts|632|未判定|起動中の停止競合で接続が残る、または早期切断される条件と代替を未照合|tests/unit/auth-server-runtime-owner.test.ts:632; src/auth/server-runtime-owner.ts:363: 未判定
- CASE|tests/unit/auth-server-runtime-owner.test.ts|684|未判定|起動失敗と停止が競合した場合の cleanup と代替を未照合|tests/unit/auth-server-runtime-owner.test.ts:684; src/auth/server-runtime-owner.ts:363: 未判定
- CASE|tests/unit/auth-server-runtime-owner.test.ts|718|未判定|テスト fixture の分離不良が他ケースの観測に与える影響と、他の検証手段を未照合|tests/unit/auth-server-runtime-owner.test.ts:718: 未判定
- CASE|tests/unit/auth-server-runtime-owner.test.ts|745|未判定|停止失敗時のエラー秘匿と依存破棄が実プロセスへ及ぼす影響および代替を未照合|tests/unit/auth-server-runtime-owner.test.ts:745; src/auth/server-runtime-owner.ts:363: 未判定
- CASE|tests/unit/auth-server-runtime-owner.test.ts|775|未判定|起動失敗時のエラー秘匿と部分生成した接続の cleanup の代替を未照合|tests/unit/auth-server-runtime-owner.test.ts:775; src/auth/server-runtime-owner.ts:363: 未判定
- CASE|tests/unit/auth-server-runtime-owner.test.ts|796|未判定|登録入口から owner が起動し依存を公開する経路と代替を未照合|tests/unit/auth-server-runtime-owner.test.ts:796; src/auth/server-production-runtime.ts:1026: 未判定
- CASE|tests/unit/auth-server-bootstrap.test.ts|299|未判定|Provider fixture の行・カウンタ・transaction 分離が他ケースに与える影響と代替を未照合|tests/unit/auth-server-bootstrap.test.ts:299: 未判定
- CASE|tests/unit/auth-server-bootstrap.test.ts|372|未判定|本番 Finalizer override の拒否条件と実起動経路、代替を未照合|tests/unit/auth-server-bootstrap.test.ts:372; src/auth/server-bootstrap.ts:1597: 未判定
- CASE|tests/unit/auth-server-bootstrap.test.ts|402|未判定|非本番 Finalizer port の形状検証が利用者に及ぼす影響と代替を未照合|tests/unit/auth-server-bootstrap.test.ts:402: 未判定
- CASE|tests/unit/auth-server-bootstrap.test.ts|417|未判定|注入した Request・Audit bridge が実リクエストへ届く経路と owner 側テストとの差を未照合|tests/unit/auth-server-bootstrap.test.ts:417; tests/unit/auth-server-runtime-owner.test.ts:198: 未判定
- CASE|tests/unit/auth-server-bootstrap.test.ts|469|未判定|異なる Browser 認証境界を持つ composition の拒否と owner 側テストとの差を未照合|tests/unit/auth-server-bootstrap.test.ts:469; tests/unit/auth-server-runtime-owner.test.ts:236: 未判定
- CASE|tests/unit/auth-server-bootstrap.test.ts|489|未判定|公開 Route 依存の変更可能性が実リクエストへ及ぼす影響と代替を未照合|tests/unit/auth-server-bootstrap.test.ts:489: 未判定
- CASE|tests/unit/auth-server-bootstrap.test.ts|511|未判定|注入 identity upsert を含む OAuth bridge の実 callback 経路と代替を未照合|tests/unit/auth-server-bootstrap.test.ts:511; tests/integration/github-oauth.test.ts:353: 未判定
- CASE|tests/unit/auth-server-bootstrap.test.ts|615|未判定|Provider callback 不在時の OAuth 失敗挙動と実リクエスト側の代替を未照合|tests/unit/auth-server-bootstrap.test.ts:615; tests/integration/github-oauth.test.ts:499: 未判定
- CASE|tests/unit/auth-server-bootstrap.test.ts|644|未判定|APP_BASE_URL 正規化と Secure 設定が Cookie・origin に及ぼす影響と代替を未照合|tests/unit/auth-server-bootstrap.test.ts:644: 未判定
- CASE|tests/unit/auth-server-bootstrap.test.ts|656|未判定|失効要求の opaque material が D2 に渡らない場合の実リクエスト影響と代替を未照合|tests/unit/auth-server-bootstrap.test.ts:656; tests/integration/auth-security.test.ts:174: 未判定
- CASE|tests/unit/auth-server-bootstrap.test.ts|670|未判定|不正 Secure 設定の拒否と入力秘匿が実起動に及ぼす影響と代替を未照合|tests/unit/auth-server-bootstrap.test.ts:670: 未判定
- CASE|tests/unit/auth-server-bootstrap.test.ts|681|未判定|不正 APP_BASE_URL の拒否と入力秘匿が実起動に及ぼす影響と代替を未照合|tests/unit/auth-server-bootstrap.test.ts:681: 未判定
- CASE|tests/unit/auth-server-bootstrap.test.ts|699|未判定|不正 HMAC 環境・任意設定の拒否と秘匿について実起動経路と代替を未照合|tests/unit/auth-server-bootstrap.test.ts:699: 未判定
- CASE|tests/unit/auth-server-bootstrap.test.ts|729|未判定|非本番 Finalizer の設定エラー保持と他の失敗の扱いについて到達経路と代替を未照合|tests/unit/auth-server-bootstrap.test.ts:729: 未判定
- CASE|tests/unit/invite-repository.test.ts|299|未判定|招待発行時の宛先正規化・ハッシュ保存・7 日期限が壊れる場合の実保存経路と DB 代替を未照合|tests/unit/invite-repository.test.ts:299; src/auth/server-bootstrap.ts:1117; requirements/02-project-access.md:54: 未判定
- CASE|tests/unit/invite-repository.test.ts|328|未判定|招待状態と終端遷移の検査が壊れた場合の実受諾経路と代替を未照合|tests/unit/invite-repository.test.ts:328; requirements/02-project-access.md:55: 未判定
- CASE|tests/unit/invite-repository.test.ts|348|未判定|期限境界や終端状態の再利用を誤ると期限切れ・再利用受諾が起こり得る。DB テストとの具体的差分を未照合|tests/unit/invite-repository.test.ts:348; requirements/02-project-access.md:58; tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:23: 未判定
- CASE|tests/unit/invite-repository.test.ts|431|未判定|期限到達時の拒否と PENDING を先に変更しない挙動について、製品上の影響と代替を未照合|tests/unit/invite-repository.test.ts:431; requirements/02-project-access.md:58: 未判定
- CASE|tests/unit/invite-repository.test.ts|457|未判定|同時受諾と Project・version 条件が壊れた場合の DB 故障と統合テストとの差を未照合|tests/unit/invite-repository.test.ts:457; tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:89: 未判定
- CASE|tests/unit/invite-repository.test.ts|485|未判定|招待 identity の正規化・拒否結果が実受諾に及ぼす影響と代替を未照合|tests/unit/invite-repository.test.ts:485; src/control-server/invite/invite-lifecycle.ts:326: 未判定
- CASE|tests/unit/invite-repository.test.ts|507|未判定|hash と expected version の入力境界の故障が実操作へ及ぶ条件と代替を未照合|tests/unit/invite-repository.test.ts:507; src/control-server/persistence/invite-repository.ts:493: 未判定
- CASE|tests/unit/invite-repository.test.ts|524|未判定|version 検証が予期せず例外を投げた場合の安全なエラー変換と実到達可能性・代替を未照合|tests/unit/invite-repository.test.ts:524; src/control-server/persistence/invite-repository.ts:493: 未判定
- CASE|tests/unit/invite-repository.test.ts|538|未判定|validator の予期しない例外に対する安全なエラー変換と実到達可能性・代替を未照合|tests/unit/invite-repository.test.ts:538; src/control-server/persistence/invite-repository.ts:493: 未判定
- CASE|tests/unit/invite-repository.test.ts|569|未判定|不正な Project scope・role・hash・version で書込みが発生する故障と実経路・代替を未照合|tests/unit/invite-repository.test.ts:569; src/control-server/persistence/invite-repository.ts:493: 未判定
- CASE|tests/unit/invite-repository.test.ts|625|未判定|内部 token-hash lookup と破損保存行の扱いが実リクエストに及ぼす影響と代替を未照合|tests/unit/invite-repository.test.ts:625; src/control-server/persistence/invite-repository.ts:493: 未判定
- CASE|tests/unit/invite-repository.test.ts|657|未判定|token 遷移の descriptor 不正時に先行書込みが残る故障の実 transaction 経路と代替を未照合|tests/unit/invite-repository.test.ts:657; src/control-server/persistence/invite-repository.ts:708: 未判定
- CASE|tests/unit/invite-repository.test.ts|685|未判定|遷移後に不正な保存データが検出された場合の rollback と DB テストの代替範囲を未照合|tests/unit/invite-repository.test.ts:685; src/control-server/persistence/invite-repository.ts:708: 未判定
- CASE|tests/unit/invite-repository.test.ts|708|未判定|再発行・callback・Audit 失敗時に部分書込みが残る故障と実 DB 代替を未照合|tests/unit/invite-repository.test.ts:708; src/control-server/persistence/invite-repository.ts:708; tests/integration/awop-invite-production-composition.test.ts:1: 未判定
- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|41|未判定|不正 access 入力で Task 読取りや副作用に進む条件と実呼出元・代替を未照合|tests/unit/awop-02-08-project-access-handoff.test.ts:41; src/auth/server-bootstrap.ts:1597: 未判定
- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|56|未判定|入力の予期しない accessor 例外を伝播する必要性と実入力での到達可能性を未照合|tests/unit/awop-02-08-project-access-handoff.test.ts:56: 未判定
- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|68|未判定|Project 退出時の対象限定失効と WAITING event の実経路・代替を未照合|tests/unit/awop-02-08-project-access-handoff.test.ts:68; src/auth/server-bootstrap.ts:1597: 未判定
- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|129|未判定|必要権限の無効化時に対象 Task だけを停止する経路の現行要件と代替を未照合|tests/unit/awop-02-08-project-access-handoff.test.ts:129; src/control-server/authorization/role-permission-mutation.ts:702: 未判定
- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|184|未判定|最後の Project Admin の自己退出を拒否する実 mutation と代替テストを未照合|tests/unit/awop-02-08-project-access-handoff.test.ts:184; src/control-server/persistence/membership-repository.ts:695: 未判定
- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|214|未判定|本番構成で port 不足を拒否する検査と 221 行の代替範囲を未照合|tests/unit/awop-02-08-project-access-handoff.test.ts:214; tests/unit/awop-02-08-project-access-handoff.test.ts:221: 未判定
- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|221|未判定|本番 port 不足の拒否と明示 reader の選択が実構成に与える影響および代替を未照合|tests/unit/awop-02-08-project-access-handoff.test.ts:221; src/auth/server-bootstrap.ts:1597: 未判定
- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|256|未判定|本番 waiting adapter が利用不能なときの fail-closed と Task 非更新の実呼出し・代替を未照合|tests/unit/awop-02-08-project-access-handoff.test.ts:256; src/control-server/project-access/project-access-mutation-adapters.ts:374: 未判定
- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|286|未判定|in-memory waiting port の replay・payload conflict が製品経路に必要か、代替を未照合|tests/unit/awop-02-08-project-access-handoff.test.ts:286; src/control-server/project-access/project-access-mutation-adapters.ts:374: 未判定
- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|312|未判定|waiting port が利用不能な場合に失効・Audit より前に失敗する観測について実 transaction rollback と代替を未照合|tests/unit/awop-02-08-project-access-handoff.test.ts:312; src/auth/server-bootstrap.ts:1603: 未判定
- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|357|未判定|Controller conflict 時の副作用抑止について現行製品経路の到達可能性と代替を未照合|tests/unit/awop-02-08-project-access-handoff.test.ts:357; src/control-server/project-access/project-access-mutation.ts:165: 未判定
- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|405|未判定|未知 Task 状態で失効・Audit を行わない条件の実保存値からの到達可能性と代替を未照合|tests/unit/awop-02-08-project-access-handoff.test.ts:405; src/control-server/project-access/project-access-mutation.ts:100: 未判定
- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|448|未判定|active Task がない退出時の CONTINUE・失効・Audit の実 transaction と代替を未照合|tests/unit/awop-02-08-project-access-handoff.test.ts:448; src/control-server/persistence/membership-repository.ts:695: 未判定
- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|486|未判定|退出済み Membership で Browser 失効 port が成功するケースについて、拒否側と実 DB 代替を未照合|tests/unit/awop-02-08-project-access-handoff.test.ts:486; src/auth/server-bootstrap.ts:1597: 未判定
- CASE|tests/unit/awop-02-08-project-access-handoff.test.ts|510|未判定|Project Access Audit の共通 append store への変換が壊れた場合の実永続化と代替を未照合|tests/unit/awop-02-08-project-access-handoff.test.ts:510; src/auth/server-bootstrap.ts:1597: 未判定

## Findings

- 報告（未検証）: 観測: 招待の 7 日有効期限と受諾時の再確認は requirements/02-project-access.md:54 と :58 に記載されている。招待 repository は src/control-server/invite/invite-lifecycle.ts:326 と src/auth/server-bootstrap.ts:1117 から構成される。
- 報告（未検証）: 観測: 通常チェックは package.json:52 の test:run:regular を使い、専用 DB の critical integration gate は .github/workflows/ci.yml:65 と :93 以降に別途列挙される。列挙だけでは個々の代替カバレッジを証明できない。
- 報告（未検証）: 未解決: 指定各テストの全 assertion と対応する製品経路、要件、近い代替テストの照合が不足しているため、現時点で削除を推奨できない。

## Follow-up

- 各未判定ケースについて、テスト本体から製品の起動または認証済みリクエスト、永続化・transaction まで追い、近い unit／専用 DB テストの assertion を照合する。
