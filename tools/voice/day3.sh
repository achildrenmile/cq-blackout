#!/bin/bash
# As day2.sh, for day three. Its files go to public-day3/voice, which only a build with CQ_DAY3=1 takes along.
DAY=day3 exec "$(dirname "$0")/day2.sh" "$@"
