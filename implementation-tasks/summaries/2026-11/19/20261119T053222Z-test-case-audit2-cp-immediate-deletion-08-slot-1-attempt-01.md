# test-case-audit2-cp-immediate-deletion-08 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-08
- Worker: slot-1
- Attempt: c6d66a1b-55a8-4781-9340-985bc0054feb
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:32:22.967Z

## 実行結果

固定コミットのHEADと旧台帳、対象宣言を確認した。28宣言のうち17宣言を判定し、残る11宣言は実装の到達経路または固定代替の照合が不足するため未判定とした。PR通常検証と手動DB Gateは実行条件が異なる。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: e093d39b45979b5e05303a6bb7f6600b8e4b0c6f
- 読み取り専用の静的調査: 旧台帳、対象テスト本体、関連実装とCIの一部を照合。テスト、DB操作、外部接続は実行していない。
- CASE|tests/project-invites/awop-09-19-c16-invite-read.test.ts|82|残す|招待情報と秘密値非露出の同条件はDBテストにあるが、そのGateはPRで自動実行されず通常検証から観測が失われる|tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts:511; .github/workflows/ci.yml:150; .github/actions/run-product-database-gates/action.yml:130: 静的照合
- CASE|tests/project-invites/awop-09-19-c16-invite-read.test.ts|124|残す|許可済み空一覧の200と空配列はDBテストにあるがPR通常検証では実行されない|tests/integration/awop-09-19-c16-membership-invite-read/awop-09-19-c16-membership-invite-read.integration.test.ts:573; .github/workflows/ci.yml:150: 静的照合
- CASE|tests/project-invites/awop-09-19-c16-invite-read.test.ts|133|残す|PENDING招待の発行時刻とIDによる順序条件が欠けると一覧順が変わる。既存DB代替の複数行による順序検証は未確認|src/control-server/persistence/invite-repository.ts:635; tests/project-invites/awop-09-19-c16-invite-read.test.ts:133; .github/workflows/ci.yml:150: 静的照合
- CASE|tests/project-invites/awop-09-19-c16-invite-read.test.ts|200|残す|不正なpermissionVersionと非管理者が同時に返る場合の503優先と一覧読取停止は174行の単独入力では検査しない|src/app/api/projects/[projectId]/invites/route-implementation.ts:188; tests/project-invites/awop-09-19-c16-invite-read.test.ts:174: 静的照合
- CASE|tests/project-maps/repository-view.test.ts|100|未判定|通常Errorの503は既存テストにあるが、旧コード形状のthrowが現在の依存先から発生しないことを全経路で確認できていない|tests/project-maps/map-read-api.test.ts:357; src/app/api/projects/[projectId]/maps/route-implementation.ts:56: 到達可能性の確認不足
- CASE|tests/project-maps/viewer-progress.test.ts|193|削除可|不正failureCodeと古いDraftの503は既存ケースが検査する。追加のgetter読取順は合成getterへのアクセス順であり、通常の投影結果で必要な観測は確認できない|tests/project-maps/viewer-progress.test.ts:144; tests/project-maps/viewer-progress.test.ts:177; src/app/api/projects/[projectId]/maps/repository-view.ts:69: 静的照合
- CASE|tests/project-members/awop-09-19-c16-membership-read.test.ts|147|残す|Project絞り込み、表示名fallback、createdAtとuserIdによる順序を検査する。DB代替はPR通常Gate外で、同順序の代替も未確認|src/control-server/persistence/membership-repository.ts:621; tests/project-members/awop-09-19-c16-membership-read.test.ts:147; .github/workflows/ci.yml:150: 静的照合
- CASE|tests/unit/audit-context.test.ts|220,237|未判定|raw metadata拒否とローカルパス伏字を対象helperで検査するが、helperの公開関数から現行製品処理までの呼出し有無を十分に追えていない。保存契約側の代替へ移設が必要かも未確定|src/control-server/persistence/audit-context.ts:220; src/control-server/persistence/audit-context.ts:281; tests/unit/audit-event-contract.test.ts:115: 呼出し経路の確認不足
- CASE|tests/unit/audit-event-ingress.test.ts|130|削除可|対象ingress factoryのsrc内呼出しは定義以外に見つからず、テストが観測する偽portへの転送は現行保存経路では使われない。保存契約の検査をこの旧helperの代替として新設する必要はない|src/control-server/audit/audit-event-ingress.ts:103; src/control-server/persistence/audit-event-store.ts:282: src内の参照を静的検索
- CASE|tests/unit/audit-event-query.test.ts|121|未判定|旧query factoryの検索結果と伏字を検査するが、現行HTTP入口が同じ条件と公開結果を検査する固定代替かの照合が不足|src/control-server/audit/audit-event-query.ts:765; tests/integration/awop-09-10-audit-ingress-search.test.ts:290: 代替と実行条件の確認不足
- CASE|tests/unit/audit-event-query.test.ts|154|残す|RequestとContractをresolverへ渡し、通常監査を通過させる共有関数は現行Audit APIから呼ばれる。resolver欠落時の拒否を含む同条件の固定代替は未確認|src/control-server/audit/audit-event-query.ts:694; src/app/api/projects/[projectId]/audit/route-implementation.ts:450; src/app/api/projects/[projectId]/audit/[auditEventId]/route-implementation.ts:75: 静的照合
- CASE|tests/unit/audit-event-query.test.ts|379|未判定|旧factoryの検索port失敗時の固定エラーを検査する。現行HTTP入口に同じ障害と秘匿の観測があるか未照合|src/control-server/audit/audit-event-query.ts:765; tests/integration/awop-09-10-audit-ingress-search.test.ts:850: 現行入口の代替確認不足
- CASE|tests/unit/audit-event-query.test.ts|433|未判定|旧factoryに他Project行、重複行、resolver例外を注入して拒否を検査する。現行GET・詳細が同じ異常入力で拒否するか未照合|tests/unit/audit-event-query.test.ts:433; src/control-server/audit/audit-event-query.ts:765: 現行入口の代替確認不足
- CASE|tests/unit/audit-event-store.test.ts|132|残す|同一Projectの連番と呼出元transactionへの追記が壊れると監査順序や原子性を失う。実DB代替がPR通常検証で必須実行されることは確認できていない|tests/integration/awop-09-10-audit-event-store.test.ts:175; tests/integration/awop-09-10-audit-event-store.test.ts:198; tests/integration/awop-09-10-audit-event-store.test.ts:224; .github/workflows/ci.yml:33: 静的照合
- CASE|tests/unit/auth-browser-boundary.test.ts|175|未判定|不正期限のSession Cookie生成失敗時の固定エラーと値非露出を検査する。公開経路での同条件の例外処理と代替を確認できていない|tests/unit/auth-browser-boundary.test.ts:175; src/app/api/auth/session/activity/route-implementation.ts:26: 到達経路と代替の確認不足
- CASE|tests/unit/auth-server-bootstrap.test.ts|372|残す|本番で各Finalizer overrideを受理すると本番の依存境界を迂回し得る。各overrideを拒否する現存の同入口の代替は未確認|tests/unit/auth-server-bootstrap.test.ts:372; src/auth/server-bootstrap.ts:2046: 静的照合
- CASE|tests/unit/auth-server-bootstrap.test.ts|402|残す|非本番の各不正Finalizer portを構成時に拒否しなければ操作時に失敗し得る。各portの不正形状を検査する固定代替は未確認|tests/unit/auth-server-bootstrap.test.ts:402; src/auth/server-bootstrap.ts:2046: 静的照合
- CASE|tests/unit/auth-server-bootstrap.test.ts|417|未判定|ProviderのRequest・Auditとbrowser boundaryへの配線を検査する。削除候補のowner側198行を除く固定代替で同じ配線とlimit profileを検査するか未確認|tests/unit/auth-server-bootstrap.test.ts:417; tests/unit/auth-server-runtime-owner.test.ts:198; src/auth/server-bootstrap.ts:2046: 固定代替の確認不足
- CASE|tests/unit/auth-server-bootstrap.test.ts|469|未判定|Providerは異なるauthenticateを拒否し、ownerの236行は異なるauthorizeを使う。同一の不一致条件を固定代替が検査するか未確認|tests/unit/auth-server-bootstrap.test.ts:469; tests/unit/auth-server-runtime-owner.test.ts:236: 同一入力の代替確認不足
- CASE|tests/unit/auth-server-bootstrap.test.ts|511|残す|注入OAuth providerの認証・state・session発行をProvider compositionから使用できることを検査する。削除候補owner側433行はstateとsession発行を実行しない|tests/unit/auth-server-bootstrap.test.ts:511; tests/unit/auth-server-runtime-owner.test.ts:433; src/auth/server-bootstrap.ts:2046: 静的照合
- CASE|tests/unit/auth-server-bootstrap.test.ts|615|残す|providerまたはidentity callbackが欠ける各構成でOAuth bridgeをnullにする。両欠落条件を同入口で検査する固定代替は未確認|tests/unit/auth-server-bootstrap.test.ts:615; src/auth/server-bootstrap.ts:2046; tests/unit/auth-server-runtime-owner.test.ts:556: 静的照合
- CASE|tests/unit/auth-server-bootstrap.test.ts|729|残す|Finalizer構成中の一般例外でroute.finalizerを公開しない観測は、owner起動失敗の検査とは異なる。設定エラーの扱いも同じ入口で検査する|tests/unit/auth-server-bootstrap.test.ts:729; tests/unit/auth-server-runtime-owner.test.ts:775; src/auth/server-bootstrap.ts:2046: 静的照合
- CASE|tests/unit/auth-server-runtime-owner.test.ts|198|残す|owner経由で注入したRequest・Auditと共通認証境界、limit profileが公開されなければ各Routeの配線が壊れる。Provider直接の417行はownerを通らず、同時削除候補でもある|tests/unit/auth-server-runtime-owner.test.ts:198; tests/unit/auth-server-bootstrap.test.ts:417; src/auth/server-runtime-owner.ts:363: 静的照合
- CASE|tests/unit/auth-server-runtime-owner.test.ts|433|残す|注入callbackの呼出しが既定Prisma upsertを使わずOAuth getterだけから利用できることを検査する。既定callbackの493行とは入力条件が異なり、両方が削除候補|tests/unit/auth-server-runtime-owner.test.ts:433; tests/unit/auth-server-runtime-owner.test.ts:493; src/auth/server-runtime-owner.ts:363: 静的照合
- CASE|tests/unit/auth-server-runtime-owner.test.ts|493|残す|callback未注入時にownerのPrismaへGitHub identity upsertが届かなければログインできない。注入callbackの433行は既定経路を通らず、両方が削除候補|tests/unit/auth-server-runtime-owner.test.ts:493; tests/unit/auth-server-runtime-owner.test.ts:433; src/auth/server-runtime-owner.ts:363: 静的照合
- CASE|tests/unit/auth-server-runtime-owner.test.ts|556|残す|起動途中に依存getterが公開されないことと二重起動の共有を検査する。通常起動257行は保留中の公開を観測しない|tests/unit/auth-server-runtime-owner.test.ts:556; tests/unit/auth-server-runtime-owner.test.ts:257; src/auth/server-runtime-owner.ts:363: 静的照合
- CASE|tests/unit/awop-02-01-auth-server-production-runtime.test.ts|18|残す|Invite、Plan、Baselineの必須依存が欠けた構成を拒否できなければ起動後の認可や委譲が失敗する。getter順以外の拒否を同条件で検査する固定代替は未確認|tests/unit/awop-02-01-auth-server-production-runtime.test.ts:18; src/auth/server-production-runtime.ts:241; src/auth/server-production-runtime.ts:296: 静的照合

## Findings

- 報告（未検証）: 観測事実: C16のDBテストはproduct database gateに登録されているが、そのジョブはworkflow_dispatch限定であり、pull requestの通常checkと同等の実行入口ではない。
- 報告（未検証）: 提案: 未判定の11宣言は、現行呼出し元と同じ入力・観測を持つ固定代替、そのCI実行条件を照合してから判断する。

## Follow-up

- 未判定11宣言の現行実装経路と固定代替を追加調査する。
