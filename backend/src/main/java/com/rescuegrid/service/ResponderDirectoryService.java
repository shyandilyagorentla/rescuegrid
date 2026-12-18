package com.rescuegrid.service;

import com.rescuegrid.dto.assignment.ResponderSummaryResponse;
import com.rescuegrid.entity.AppUser;
import com.rescuegrid.enums.Role;
import com.rescuegrid.repository.AppUserRepository;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ResponderDirectoryService {

    private final AppUserRepository userRepository;

    public ResponderDirectoryService(
            AppUserRepository userRepository
    ) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<ResponderSummaryResponse> listResponders(
            Long requesterId
    ) {
        AppUser requester = userRepository.findById(requesterId)
                .filter(AppUser::isEnabled)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Coordinator or administrator required"
                        )
                );

        if (requester.getRole() != Role.ADMIN
                && requester.getRole() != Role.COORDINATOR) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Coordinator or administrator required"
            );
        }

        return userRepository
                .findAllByRoleAndEnabledTrueOrderByFullNameAscIdAsc(
                        Role.RESPONDER
                )
                .stream()
                .map(user -> new ResponderSummaryResponse(
                        user.getId(),
                        user.getFullName()
                ))
                .toList();
    }
}
