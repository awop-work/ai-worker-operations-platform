# AWOP-10-35-C16: Runner Finalizer/Transport CI collection

- 状態：DONE
- 優先度：P0
- 見積もり：0.5人日
- 対応要件：AWOP-10-35 originalplan1-D/3-D/5 and requirements/04-workflow.md Finalizer/replay/safe-stop,10-deployment-and-quality.md CI validation
- 対応AC：該当なし（利用者依頼）
- 依存：Current installedNode24/deps and existing compiledtests, no externalprerequisite

## 目的

Make the existing19core Finalizer/Transport regressions run in normal CI. Current unit/integration globs omit both directories despite compilation. This removes an execution-ownership gap, without runtime behavior changes.

## Write Scope

- `runner:package.json` only `scripts.test:unit:compiled`

## 対象

- [ ] Connect the two already-tested suites to existing unit collection.
- [ ] Validate exact collection and affected unsigned distribution metadata.

## 対象外

Newtests, test/compiler/workflow changes, dependencies/pins/lockfile/engines, product/native/Finalizer recovery fixes, signing/publication/Guest operations.

## 受け入れ条件

- [x] Append only .test-dist/tests/finalizer/*.test.js and .test-dist/tests/transport/*.test.js to existing test:unit:compiled script, preserving previous unit globs/order and every other package field/script/Nodeengine/dependency/pin. Existing normal CI Unit step calls this script and will execute existing Finalizer16+Transport3 tests; do not addduplicatecompiler or newworkflow/job.
- [x] Pass existing test compile and explicit two additional compiled suites:19tests19pass0skip. Confirm their exact existing files/collection and normal CI caller and unchanged separate Release validation. No test bodies/production/native/recovery/Git behavior changes, no newtests or suppressions. Pass diffcheck; preserve allforeignNode/C1/C5/C6 edits and lockfile.
- [x] Coordinator verifies exact script-only change and current inputs, then runs new full Unit collection requiring966tests/965pass/onlyexisting1signedappfixtureSkip/0fail, and rebuilds/verifies unsigned bundle+DMG because bundled package metadata changes. Already passed unchanged-runtime243Integration/Native need not repeat. Record hashes/actualcounts/skip reason and no hosted/signed/Guest claims.

## 検証と分担

Worker edits one script and runs existing compile plus exacttwoextra suites19tests/diff. Report completed localimplementation with Root-owned fullUnit/distribution verification pending; no falseacceptance. Root just ran408trackedinputs+newC5module: Unit947/946pass/1knownsignedfixtureSkip, C2onepass, Integration243pass0skip, Native and unsigneddir/DMGverify pass. Samecore runtime source/dependencies retained; only collection and shippedpackageJSON change. Root reruns new Unit command and unsignedbundle/verify on owned source/output, no unnecessary repeatedIntegration/Native. No install/network/realGitremote/signing/commit/push.

## Corrected Release observation

Direct current runner-release.yml inspection shows Validate Runner package runs typecheck and build, followed by unsigned bundle/sign/notarize/verification; it has no Unit step. This task does not add one or claim it existed. Only normal CI collection changes. Release workflow, its gates and typecheck stay unchanged.

## 2026-11-18の受け入れ

現行差分、受け入れ条件、検証結果と独立レビューを照合し、Coordinator が受け入れた。[Coordinatorの現行受け入れ記録](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261118T080535Z-coordinator-acceptance.md)

966件は当初の収集範囲の記録。現行のコマンドで1,496件を収集し、1,495件成功、既存の署名済み配布物用1件をスキップし、失敗0件だった。
