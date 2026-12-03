# SupervisorとContract Draftのエラー中継整理

- Supervisorの3箇所とContract Draftの1箇所で、既存のエラー生成関数へ引数をそのまま渡すだけの中継関数を削除した。生成されるエラーと呼出し順は維持した。
- 関連Unit 65件、Control Plane Test型検査、変更箇所のLint、差分形式検査が成功した。検証したSourceと反映後のSourceは一致した。
- これは中継の削除であり、残っている独自エラー生成処理の撤去や、実DBを含む最終検証の完了を意味しない。
