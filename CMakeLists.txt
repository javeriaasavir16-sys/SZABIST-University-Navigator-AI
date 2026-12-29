cmake_minimum_required(VERSION 3.10)

project(SZABIST_Navigator_DSA)

set(CMAKE_CXX_STANDARD 17)

include_directories(include)

add_executable(chatbot_dsa
    main.cpp
    data_structures/array.cpp
    data_structures/linked_list.cpp
    data_structures/stack.cpp
    data_structures/queue.cpp
    data_structures/circular_queue.cpp
    data_structures/priority_queue.cpp
    data_structures/hash_table.cpp
    algorithms/linear_search.cpp
    algorithms/binary_search.cpp
    algorithms/bubble_sort.cpp
    algorithms/selection_sort.cpp
    algorithms/insertion_sort.cpp
    algorithms/bfs.cpp
    algorithms/dfs.cpp
)