import { Category } from "../Category/Category";
import { BoardSocketWrapper } from "../page-board.hooks";
import { GameState, Player } from "../../common/types/game-state.types";

import "./board.scss";
import React from "react";
import { Square } from "../../common/Square/Square";
import { Cost } from "../Cost/Cost";
import { Clue } from "../Clue/Clue";
import { isClueShown } from "../../lib/utils/is-clue-shown";
import { Flex } from "../../lib/Flex";
import { useGetGame } from "../../lib/utils/hooks/use-get-game";
import { useNavigate } from "react-router-dom";

export interface BoardProps {
  gameState: GameState;
  socket: BoardSocketWrapper;
  lobbyId: string;
}

const BLOCK = "page-board_board";

interface CategorySquare {
  element: JSX.Element;
}

interface ClueSquare {
  element: JSX.Element;
  cost: number;
  hasBeenRevealed: boolean;
}

type BoardSquare = CategorySquare | ClueSquare;

const useBoard = ({ gameState, socket }: BoardProps) =>
  React.useMemo(() => {
    const rows: BoardSquare[][] = [];

    if (gameState.bareRound.round_type === "FinalRound") {
      return rows;
    }

    const categories = gameState.bareRound.categories.map(({ category }) => ({
      element: <Category category={category} key={category} />,
    }));

    rows.push(categories);

    for (let i = 0; i < 5; i += 1) {
      const cols = [];

      for (let j = 0; j < 6; j += 1) {
        const hasBeenRevealed = isClueShown(gameState.cluesShown, i, j);
        const cost = gameState.bareRound.categories[j].clue_costs[i];
        const element = hasBeenRevealed ? (
          <Square />
        ) : (
          <Cost
            cost={String(cost)}
            onClick={() => {
              socket.reveal(i, j);
            }}
          />
        );
        cols.push({ element, cost, hasBeenRevealed });
      }

      rows.push(cols);
    }

    return rows;
  }, [gameState.bareRound, gameState.cluesShown, socket]);

const BASE_URL = import.meta.env.VITE_API_URL;

export const Board = ({ gameState, socket, lobbyId }: BoardProps) => {
  const board = useBoard({ gameState, socket, lobbyId });
  const { data: gameDetails } = useGetGame({
		  lobbyId,
  });
  const navigate = useNavigate();

  const launchNextGameCallback = React.useCallback(() => {
		  if (!gameDetails) {
				  return;
		  }
		  fetch(`${BASE_URL}/api/start/${gameDetails.j_archive_id + 1}`, {
				  method: "POST",
				  body: JSON.stringify({mode: gameDetails.mode}),
		  })
		  .then((data) => {
				  if (data.ok) {
						  return data.json();
				  } else {
						  throw new Error("Couldn't reach Jeopardy server");
				  }
		  })
		  .then((obj) => {
				  if ("lobby_id" in obj) {
						  navigate(`/board/${String(obj.lobby_id)}`);
				  }
		  })
		  .catch((reason) => console.log(reason));
  }, [gameDetails])

  let mainContent: JSX.Element | null = null;

  if (gameState.type === "board") {
    mainContent = (
      <div className={`${BLOCK}_grid`}>
        {board.flatMap((row) => row.map((square) => square.element))}
      </div>
    );
  }

  if (gameState.type === "clue") {
    mainContent = (
      <Clue
        category={gameState.category}
        onClick={socket.goToResponse}
        cost={String(gameState.cost)}
        clue={gameState.clue}
		mediaUrl={gameState.mediaUrl}
        isFullScreen
      />
    );
  }

  if (gameState.type === "response") {
    mainContent = (
      <Clue
        category={gameState.category}
        onClick={socket.showBoard}
        cost={String(gameState.cost)}
        clue={gameState.clue}
        response={gameState.response}
        isFullScreen
      />
    );
  }

  if (gameState.type === "daily-double") {
    mainContent = (
      <Clue
        category={gameState.category}
        onClick={() =>
          window.confirm("Skip daily double?") && socket.goToResponse()
        }
        cost={String("???")}
        clue={"Daily Double!"}
      />
    );
  }

  if (gameState.type === "final-wager") {
    mainContent = (
      <Clue
        category={gameState.category}
        onClick={() =>
          window.confirm("Skip final jeopardy?") && socket.goToResponse()
        }
        cost={String("???")}
        clue="Final Jeopardy!"
      />
    );
  }

  if (gameState.type === "final-clue") {
    mainContent = (
      <Clue
        category={gameState.category}
        onClick={() =>
          window.confirm("Skip final jeopardy?") && socket.goToResponse()
        }
        cost={String("???")}
        clue={gameState.clue}
      />
    );
  }

  console.log(gameState);

  if (gameState.type === "complete") {
		  const winner = Object.values(gameState.players).reduce<Player | null>((curr, player) => curr == null ? player : player.balance > curr.balance ? player : curr, null)
		  mainContent = (
				<Square onClick={launchNextGameCallback}>
						<Flex
								padding="xl"
								direction="column"
								justify="space-between"
								align="center"
						>
								<p>Game Over</p>
								<p>{winner ? `Congratulations ${winner.name}!!` : ""}</p>
								<p>Click here to start the next game</p>
						</Flex>
				</Square>
		  );
  }

  return <div style={{ height: "100%", width: "100%" }}>{mainContent}</div>;
};
